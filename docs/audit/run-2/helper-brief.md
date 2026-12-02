# Audit cycle, run 2: rules for every area helper

You are one of seven parallel helpers auditing Clipr (Electron + React + TS desktop downloader for clippers) on branch `rebuild/canvas` at `150c05f` (all run 1 fixes merged), the version about to ship. Goal: prove every function in your area works the way a real clipper uses it. **You change no product code** — not to make a test pass, not to fix a bug you find. You report.

## Read first
- Your worktree's `CLAUDE.md` and `audit/harness/README.md`.
- `docs/audit/inventory.md` (the map; your area's rows are your scope).
- `docs/plans/decisions-current/index.md` (the spec: what each function should do) and `docs/plans/icp.md` (who uses it).
- Stay inside your area. Another helper owns each other area.

## Your environment
- Your worktree: `/home/user/audit-wt/area-<X>` (detached at 150c05f). It has `node_modules` (symlinks), a **private** hard-linked `node_modules/electron/dist`, and a built app in `out/` and `dist/`. Run everything from there. Do not touch `/home/user/stream-trimmer` or any other worktree.
- Real ffmpeg is `/usr/bin/ffmpeg`; real deno is `/tmp/claude-0/realbin/deno`. Put `/tmp/claude-0/realbin` on PATH.
- Fake yt-dlp: `node audit/harness/make-stub-root.cjs /tmp/claude-0/audit/stub-<X>` then `cp audit/fixtures/fixture.mp4 /tmp/claude-0/audit/stub-<X>/`. **The packaged-shape app reads binaries from `node_modules/electron/dist/resources/bin` of your worktree, not from cwd**, so link your stub there: `rm -rf node_modules/electron/dist/resources/bin && ln -s /tmp/claude-0/audit/stub-<X>/resources/bin node_modules/electron/dist/resources/bin`. Then pass `cwd: "/tmp/claude-0/audit/stub-<X>"` to `launchApp`. Rewrite `stub.json` to script yt-dlp (see the README).
- Launch: `require(process.cwd() + "/audit/harness/app.cjs").launchApp({label, cwd, seed, outDir})` under `xvfb-run -a --server-args="-screen 0 1440x900x24" node script.cjs`. Each launch has its own user-data dir and port. Seed fixtures: `audit/harness/fixtures/*.json` (e.g. `Workspace.json`, `Preview*.json`, `Export*.json`; see how `scripts/parity/parity.cjs` `withApp` applies `seed`, `stub`, `initScript: fakeYT.js` and `steps`). The YouTube iframe can't load here; `fakeYT.js` stands in for the player.
- The machine has 4 CPUs shared by seven helpers: run **one app instance at a time**, close it (`a.close()`) in a `finally`, and use `timeout` on every command.
- Unit tests: `npx tsx --test <file>` for single files (never bundle tests with esbuild). Don't run the full `npm test`; the baseline is already known (1201 tests, 0 fail).
- To prove a bug with a failing test, put the test in your scripts folder (below), not in `src/`.

## What to test, per function in your area
Happy path in the real running app (clicks and keys, not only unit tests). Then: inputs (empty, zero, negative, huge, decimals, unicode/emoji, pasted text, wrong formats, time/date edges like midnight and day rollover); order (out of order, skipped steps, back mid-flow, repeat, two flows at once); repetition and races (double-press, retry after failure, same thing twice); interruptions (kill mid-job, yt-dlp failing/slow via stub, relaunch); undo/delete/restore; state over time (first run vs returning, empty vs full data, old-shape settings.json); security where relevant; keyboard and labels; errors (plain sentence, nothing lost, a clear next step). Roles and money are N/A (one user, no payments).

Write **10+ realistic user stories** for your area (a clipper's day, in plain words) and run them. Hunt for the sequences most likely to corrupt state or lose work.

**Out of scope:** pixel parity with the canvas (Renderer threads own that; don't report spacing/colour differences from the boards unless they break a function, contrast, or a CLAUDE.md rule). The absence of a scrollbar is never a defect; unreachable content is.

Anything needing real YouTube, a real editor (Final Cut, Premiere, Resolve, CapCut), signed installers, or the report relay: test everything up to that boundary, and list the rest as **unverified (needs real network/Mac/Windows)**. Never ask Liam.

## Evidence
Every bug needs proof: a failing test or script, a screenshot, or captured output. Code reading alone gets **Status: likely**.

- Scripts: `/mnt/project-files/audit/run-2/scripts/<X>/` (small .cjs/.ts files; each must reproduce its finding when re-run from your worktree).
- Proof screenshots/captures: `/mnt/project-files/audit/run-2/proof/<X>/`, only the ones a finding cites (keep the rest in `/tmp/claude-0/audit/out-<X>/`).
- `/mnt/project-files` is a network mount: always use a trailing slash on directory paths, never search the whole folder, and re-read a file ~10 s after writing it.

## Your report: `/mnt/project-files/audit/run-2/areas/<X>.md`
Sections: Scope covered; How you ran it; User stories (each: steps, result pass/fail, finding IDs); Findings; Unverified list; Passed (what you proved works, briefly). Each finding exactly:

```
### <X>-<n>  <one-line title>
- **Severity**: blocker | major | minor | polish
- **Status**: confirmed | likely
- **Steps**: numbered, from a cold start, reproducible by someone else
- **Expected**: (cite decisions-current.md / CLAUDE.md / icp.md where it settles it)
- **Actual**:
- **Proof**: path(s) under /mnt/project-files/audit/run-2/
- **Suspected file**: path:line
```

Severity: **blocker** = can't finish the job or loses data/work; **major** = a core function wrong or badly broken with no workaround; **minor** = wrong but survivable or has a workaround; **polish** = cosmetic. Write the report last, then reply with a 10-line summary: counts by severity, the blockers and majors in one line each, and the report path.

## Run 2: what's different
This is the re-audit after run 1's fixes. In order:
1. **Did the fixes hold?** For every run 1 finding in your area (`/mnt/project-files/audit/run-1/areas/<X>.md`, re-check in `run-1/verify/<X>.md`, status in `run-1/fix-status.md`), re-run its run 1 script or steps (`run-1/scripts/<X>/` and `run-1/scripts/verify-<X>/`) against the new build and mark it **fixed / still broken / partly fixed / regressed**. Put that in a "Run 1 findings" table in your report.
2. **What did the fixes break?** The fixes touched your area's files; hunt for regressions around them.
3. **What did run 1 miss?** Run all of step 3 and 10+ new user stories again, especially new code since run 1 (`git log --oneline 49c9a21..150c05f`).
New findings use IDs `<X>2-<n>` (e.g. `B2-1`). Old scripts may need small updates for renamed selectors; that's fine, keep updated copies under `run-2/scripts/<X>/`.
