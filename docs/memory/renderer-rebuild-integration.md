---
name: renderer-rebuild-integration
description: State of the overnight renderer rebuild on rebuild/canvas and how the parity tool and workspace fixture work
metadata:
  type: project
  modified: 2026-11-24T20:21:59.143Z
---

On 2026-11-24 the Renderer rebuild (R1 to R6 plus Engine) was integrated on `rebuild/canvas` in xxxxxLiam/stream-trimmer, all `[skip release]`, nothing on main. Summary: /mnt/project-files/handoffs/renderer-rebuild-morning.md; parity images in /mnt/project-files/parity/.

Parity: `xvfb-run -a npm run parity -- <Board> --snapshot pending --window 0 --fixture <name>` (see audit/harness/README.md). Needs `node node_modules/electron/install.js`, `npm run build:electron`, and `STUB_BIN_DIR` pointing at ffmpeg/deno if not on PATH. Delete `resources/bin` before `npm test`, or engine tests fail (bundled real yt-dlp).

**Why:** the first overnight parity numbers (3 to 7%) are fixture-limited (no playable video, no marked range), so they are not a "done" signal. Floating or cropped boards (menus, 356px panel crops) cannot be compared yet.
**How to apply:** next steps are a playable-video fixture, a marked-range fixture, and crops for floating pieces. The integrator opens and merges PRs for threads whose branch is fixed (R3 pushes to claude/project-thread-p19ovg). See [[stream-trimmer-foundation]].
