# Run 2 closing pass on v18.0.0 — helper brief

Liam (25 Nov 11:59 SAST): v18.0.0 is released with all of today's builds; finish audit run 2 against it. The audit changes NO product code and pushes nothing.

- Build under test: `xxxxxLiam/stream-trimmer` tag v18.0.0 = main `fbc1499` (rebuild/canvas `4a432c4` + version bump only).
- Your worktree is already made: `/home/user/audit-wt/<your-name>` (detached at fbc1499, built `out/` + `dist/`, private hard-linked `node_modules/electron/dist`, other node_modules symlinked to `/home/user/audit-wt/v18-base`). Do not touch other helpers' worktrees or v18-base.
- Harness: `audit/harness/app.cjs` `launchApp({cwd, seed, label, outDir})` under `xvfb-run -a --server-args="-screen 0 1440x900x24"`; read `audit/harness/README.md`. The harness now sets `CLIPR_SKIP_START_FRESH=1` so seeded runs skip the Start fresh dialog (unset it when you test that dialog).
- Stub yt-dlp: existing stubs in `/tmp/claude-0/audit/stub-*` (stub-C/stub-D trim sections to their real length; the engine checks joined length). Link your own copy into YOUR worktree's `node_modules/electron/dist/resources/bin` (the packaged-shape app reads binaries there). Real ffmpeg; real deno in `/tmp/claude-0/realbin` (put it first on PATH). Run 2 scripts to reuse: `/mnt/project-files/audit/run-2/scripts/<A..G, verify-*>/`.
- Rules: every finding has proof (script output, screenshot, or failing test); code reading alone is "likely". Fields: ID, severity (blocker/major/minor/polish), steps, expected vs actual, proof, suspected file:line. New IDs for this pass: `V18-<area>-<n>`. Say "not verified against real YouTube" where it applies. Design rules are in the repo's CLAUDE.md (no visible scrollbars is never a defect by itself). Approved behaviour: docs/plans/decisions-current/index.md.
- /mnt/project-files is a network mount: trailing slash on directory paths, never search the whole folder.
- Write your report to `/mnt/project-files/audit/run-2/v18/<your-name>.md`, scripts to `run-2/v18/scripts/<your-name>/`, proof to `run-2/v18/proof/<your-name>/`. Hand back a short table. Time box: about 60 minutes.
