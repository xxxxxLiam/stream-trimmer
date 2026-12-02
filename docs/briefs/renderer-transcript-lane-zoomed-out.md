# Brief: Transcript lane shows words per thumbnail when zoomed out (Renderer)

From Planning, 29 Nov 2026. Liam picked option B (see docs/plans/workspace-decisions/index.md, 29 Nov). Sheet: design/options/transcript-lane-zoomed-out.png.

Problem: `src/renderer/src/features/player/components/TranscriptLane.tsx` drops every line narrower than 24px (`MIN_WIDTH`), so when zoomed out (Fit on a long video) the lane is empty.

Build:
1. Lane height 44px (today 32px), two lines of 12px text (line-height 16px), clamped, ellipsis.
2. When lines are narrower than a Source tile, draw one cell per Source tile. Use the same tile maths as `Filmstrip.tsx` (`levelForHeight`, `tileW`, `toT(axis, tileCentreX)`) so the cells line up exactly with the thumbnails; move that maths to a small shared util in `features/player/utils/` (both components in one feature). Cell text = the line whose time span holds the tile's centre time (or the nearest line before it; empty if none).
3. When a line is at least as wide as a tile (zoomed in), keep today's time-aligned lines, now with two-line clamping.
4. Hover a cell: the whole line (title attribute, as today).
5. The cell whose stretch holds any part of a picked section gets today's Ice tint (`bg-ice-tint-15`, inset `--ice-tint-50`). Others `text-fg-dim`. Tokens only.
6. Folded pieces of the axis draw no cells (like Filmstrip). "Getting the transcript…" waiting line unchanged.
7. Without storyboards (plain striped lane), use the plain stripe's 64px step as the tile width.

Tests (renderer): a unit test for the cell-picking util (tile centre to line, nearest-before, empty); a component test that a 2-hour transcript at Fit renders one cell per tile with text, where today it renders none. Negative control: with the old code the new test fails.
Placement per CLAUDE.md; logic-free component. `npm run check` on the pushed tree. PR per change, [skip release].
