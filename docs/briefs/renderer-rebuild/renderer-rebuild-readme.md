# Renderer rebuild to the canvas: thread split (2026-11-24, overnight)
Liam's go: build now from the canvas as drawn; refinements after. Rules for all: 00-common-rules.md. Plan: ../../plans/renderer-build-plan.md.

| Brief | Title | Owner | Starts | Waits on |
|---|---|---|---|---|
| R1-foundation.md | Renderer: Foundation and parity | Renderer | now | nothing; integrator for all |
| R2-shell.md | Renderer: Shell and panels | Renderer | now (prep) | R1 PR 1 tokens |
| R3-start-and-drawers.md | Renderer: Start, Settings and Help | Renderer | now (prep) | R1 PR 1 tokens (PR 3 components to swap in) |
| R4-preview-timeline.md | Renderer: Preview and timeline | Renderer | now (prep) | R2 PR 1 slot API; Engine items 1, 2, 4 (fixtures until then) |
| R5-left-panels.md | Renderer: Left panels | Renderer | now (prep) | R2 PR 1 slot API |
| R6-export-history.md | Renderer: Export and History | Renderer | now (prep) | R2 PR 1 slot API |

The Engine thread already running ("Engine: Transcript, names, dubs, handoff") keeps going on engine-brief-1.md. R4 uses its work where merged.
Everything merges into `rebuild/canvas` (R1 integrates). Nothing reaches main until Liam's word, via Release. Morning summary: docs/handoffs/renderer-rebuild-morning.md, written by R1.

**Late additions (21:25 SAST):** 01-late-decisions.md lists Liam's approvals since the snapshot (sign-in, states, update pill, copy, symbols, channel data, keys, paste) and who builds each. Engine brief 2 (../engine-brief-2-updater.md, new thread "Engine: Updates and sign-in", Engine) builds the app updater, silent download-tool updates with one retry, the cookie check, the always-on-top Symbols window and the update and sign-in signals. It starts now and doesn't wait on anything. Its PRs also go into `rebuild/canvas`.
