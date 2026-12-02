# Audit cycle, run 3: rules for every area helper

(Build under test = v19.0.0 code.) You are one of seven parallel helpers auditing Clipr (Electron + React + TS desktop downloader for clippers) on branch `rebuild/canvas` at `aaa7abc` (all run 2 fixes and the v18 closing-pass fixes merged: v18.0.0 plus #151–#158). Goal: prove every function in your area works the way a real clipper uses it. **You change no product code** — not to make a test pass, not to fix a bug you find. You report.

## Read first
- Your worktree's `CLAUDE.md` and `audit/harness/README.md`.
- `docs/audit/inventory.md` (the map; your area's rows are your scope).
- `docs/plans/decisions-current/index.md` (the spec: what each function should do) and `docs/plans/icp.md` (who uses it).
- Stay inside your area. Another helper owns each other area.

## Your environment
- Your worktree: `/home/user/audit-wt/area3-<X>` (detached at aaa7abc). It has `node_modules` (symlinks), a **private** hard-linked `node_modules/electron/dist`, and a built app in `out/` and `dist/`. Run everything from there. Do not touch `/home/user/stream-trimmer` or any other worktree.
- Real ffmpeg is `/usr/bin/ffmpeg`; real deno is `/tmp/claude-0/realbin/deno`. Put `/tmp/claude-0/realbin` on PATH.
- Fake yt-dlp: `node audit/harness/make-stub-root.cjs /tmp/claude-0/audit/stub3-<X>` then `cp audit/fixtures/fixture.mp4 /tmp/claude-0/audit/stub3-<X>/`. **The packaged-shape app reads binaries from `node_modules/electron/dist/resources/bin` of your worktree, not from cwd**, so link your stub there: `rm -rf node_modules/electron/dist/resources/bin && ln -s /tmp/claude-0/audit/stub3-<X>/resources/bin node_modules/electron/dist/resources/bin`. Then pass `cwd: "/tmp/claude-0/audit/stub3-<X>"` to `launchApp`. Rewrite `stub.json` to script yt-dlp (see the README).
- Launch: `require(process.cwd() + "/audit/harness/app.cjs").launchApp({label, cwd, seed, outDir})` under `xvfb-run -a --server-args="-screen 0 1440x900x24" node script.cjs`. Each launch has its own user-data dir and port. Seed fixtures: `audit/harness/fixtures/*.json` (e.g. `Workspace.json`, `Preview*.json`, `Export*.json`; see how `scripts/parity/parity.cjs` `withApp` applies `seed`, `stub`, `initScript: fakeYT.js` and `steps`). The YouTube iframe can't load here; `fakeYT.js` stands in for the player.
- The machine has 4 CPUs shared by seven helpers: run **one app instance at a time**, close it (`a.close()`) in a `finally`, and use `timeout` on every command.
- Unit tests: `npx tsx --test <file>` for single files (never bundle tests with esbuild). Don't run the full `npm test`; the baseline is already known (1432 tests, 0 fail).
- To prove a bug with a failing test, put the test in your scripts folder (below), not in `src/`.

## What to test, per function in your area
Happy path in the real running app (clicks and keys, not only unit tests). Then: inputs (empty, zero, negative, huge, decimals, unicode/emoji, pasted text, wrong formats, time/date edges like midnight and day rollover); order (out of order, skipped steps, back mid-flow, repeat, two flows at once); repetition and races (double-press, retry after failure, same thing twice); interruptions (kill mid-job, yt-dlp failing/slow via stub, relaunch); undo/delete/restore; state over time (first run vs returning, empty vs full data, old-shape settings.json); security where relevant; keyboard and labels; errors (plain sentence, nothing lost, a clear next step). Roles and money are N/A (one user, no payments).

Write **10+ realistic user stories** for your area (a clipper's day, in plain words) and run them. Hunt for the sequences most likely to corrupt state or lose work.

**Out of scope:** pixel parity with the canvas (Renderer threads own that; don't report spacing/colour differences from the boards unless they break a function, contrast, or a CLAUDE.md rule). The absence of a scrollbar is never a defect; unreachable content is.

Anything needing real YouTube, a real editor (Final Cut, Premiere, Resolve, CapCut), signed installers, or the report relay: test everything up to that boundary, and list the rest as **unverified (needs real network/Mac/Windows)**. Never ask Liam.

## Evidence
Every bug needs proof: a failing test or script, a screenshot, or captured output. Code reading alone gets **Status: likely**.

- Scripts: `/mnt/project-files/audit/run-3/scripts/<X>/` (small .cjs/.ts files; each must reproduce its finding when re-run from your worktree).
- Proof screenshots/captures: `/mnt/project-files/audit/run-3/proof/<X>/`, only the ones a finding cites (keep the rest in `/tmp/claude-0/audit/out-<X>/`).
- `/mnt/project-files` is a network mount: always use a trailing slash on directory paths, never search the whole folder, and re-read a file ~10 s after writing it.

## Your report: `/mnt/project-files/audit/run-3/areas/<X>.md`
Sections: Scope covered; How you ran it; User stories (each: steps, result pass/fail, finding IDs); Findings; Unverified list; Passed (what you proved works, briefly). Each finding exactly:

```
### <X>-<n>  <one-line title>
- **Severity**: blocker | major | minor | polish
- **Status**: confirmed | likely
- **Steps**: numbered, from a cold start, reproducible by someone else
- **Expected**: (cite decisions-current.md / CLAUDE.md / icp.md where it settles it)
- **Actual**:
- **Proof**: path(s) under /mnt/project-files/audit/run-3/
- **Suspected file**: path:line
```

Severity: **blocker** = can't finish the job or loses data/work; **major** = a core function wrong or badly broken with no workaround; **minor** = wrong but survivable or has a workaround; **polish** = cosmetic. Write the report last, then reply with a 10-line summary: counts by severity, the blockers and majors in one line each, and the report path.

## Run 3: what's different
This is the second re-audit. In order:
1. **Did run 2's fixes hold?** For every run 2 finding in your area (`/mnt/project-files/audit/run-2/areas/<X>.md`, re-checks in `run-2/verify/<X>.md` and `run-2/v18/*.md`, status in `run-2/fix-status.md`), re-run its script (`run-2/scripts/<X>/`, `run-2/scripts/verify-<X>/`, `run-2/v18/scripts/*/`) and mark **fixed / still broken / partly fixed / regressed**. Do the same for every run 1 item that run 2 marked **partly fixed** or **still broken** (the "Run 1 findings" table in `run-2/areas/<X>.md`).
2. **Skip rule (Liam):** items confirmed fixed in 3 reports in a row are not re-tested. No item has 3 yet, so nothing is skipped in run 3, but give each "fixed" verdict a one-line proof so the streak counts. Run 1 items that run 2 marked fixed: re-run their run 2 script only if it is cheap (under a minute); otherwise list them as "not re-run (fixed in run 2)".
3. **What did the fixes break?** Hunt for regressions around the files changed since run 2 (`git log --oneline 150c05f..aaa7abc -- <your area's paths>`).
4. **What's new?** Audit features added since run 2 in your area (see the list below) with 10+ new user stories.
New findings use IDs `<X>3-<n>`. Updated scripts go under `run-3/scripts/<X>/`. In your report put a "Run 2 findings" table and a "Run 1 leftovers" table before the new findings.

New since run 2, by area (read the PR text with `git log`/`git show` on the merges):
- **A:** Start fresh dialog (#132, #137, #158 fix), campaign clip length range (#145), area A fixes (#130, #133), quota count (V18-F-2, #158).
- **B:** timeline navigation, tools A/B/D/F/H/Z, Range tool, zoom/pinch, vertical scroll, taller Source track (#120, #126, #128, #151, #153); out point past the end (#156). Re-run `run-2/v18/scripts/v18-timeline/tN` against #153.
- **C:** making-clips fixes (#119, #123, #135, #155); the Clip-button + bank Make race (V18-M-4: try a stub that answers the browser auth probes so cuts succeed); out-of-range import (#156).
- **D:** Final Cut settings sub-page and timeline format per kind (#137, #138, cb290e5), look format.
- **E:** engine failure codes (#122), shared sign-in signal (#130), Start fresh backup (#132), settings store changes (#158).
- **F:** Help report-sent state (#138), update downloading pill (#152), window drag on start and crash screens (#157), Help zoom text (#153).
- **G:** website: check the live clipr site (main) for G2 handoff items Liam has committed; no clipr PRs.
