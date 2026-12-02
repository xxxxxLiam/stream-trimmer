# Brief: swap to lockup C (Liam approved, 25 Nov)
Decision: docs/plans/workspace-decisions/index.md, "Lockup r". Sheet: design/options/lockup-proper-r.png. Canvas 01.4 (v107). Rules: renderer-rebuild/00-common-rules.md, and PRs go into `rebuild/canvas` with [skip release].

## The lockup
The approved scissor mark, then "Clipr" in Inter 500. The r is **Inter's own r**, cut by a thin diagonal slit at the old angle and place: the left edge sits at about 50% of x-height and the right edge at about 22%, with a 0.03em gap. The piece above the slit is Ice, moved 0.025em right and 0.03em up. The rest of the r, and "Clip", are fg. This replaces lockup A's block stem and wedge.

## Source of the exact shape (do first)
Design exports the lockup as an SVG of outlined paths (the mark plus "Clipr" with the cut r, the Ice piece as its own path, on the board's grid) to `docs/design/lockup-c.svg`. It's taken from the canvas 01.4 render, so code copies it and doesn't rebuild the slit by hand. Builds wait for this file.

## What changes, and who does it
| Where | Today (rebuild/canvas) | Change | Owner |
|---|---|---|---|
| App lockup: `src/renderer/src/shared/components/BrandMark.tsx` → `BrandLockup`, used on Cold start 03.1.1 (`ColdStart.tsx`) and wherever the name shows | the mark plus plain "Clipr" text (lockup A without the cut r) | render the SVG from `clipr-lockup-c.svg`, sized as now, with the glow option kept; parity on Start at 1440×900; one test that the Ice piece is its own path in the brand colour | Renderer: Start, Settings and Help |
| CLAUDE.md, logo paragraph | "lockup A, Inter 500" | "lockup C: the mark with 'Clipr' in Inter 500, its r cut by a diagonal slit with the top piece in Ice; app, installer and tray icons are mark-only" | same PR |
| App, installer and tray icons (`build/icon.*`, `resources/icon.png`) | mark-only, approved mark (PR dd5b072) | no change. CHECKED (Engine, 25 Nov): the app has no tray code. The app icon reads at 32 px but is weak at 16 px (the mark sits inside a tile, so a blade is about 6 px). If a tray is ever added, use a mark that fills the canvas: a monochrome template on Mac, and two-tone without the tile on Windows | Engine (done) |
| Website header and favicons (public clipr repo) | — | header uses the same SVG; favicons stay mark-only and are regenerated from clipr-logo-paths.json if they still show the old mark | Website: Audit run 1 fixes. **Publishing waits for Liam's word.** |
