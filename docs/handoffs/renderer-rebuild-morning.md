# Renderer rebuild: morning summary (R1, 24 Nov overnight, final)

Everything is on `rebuild/canvas` in xxxxxLiam/stream-trimmer. **Nothing is on main.** Every commit is `[skip release]`.
`npm run check` green (887 pass, 0 fail, lint clean). Not verified against real YouTube.

## What's in
- Foundation (R1): Ice and Frost tokens, Inter, glows, shared components, approved logo, mark-only icons, restyle of LookEditor, handoff settings, campaign wizard (#29, #35, #39).
- Parity tool (#32, #50, #53, #58): crops to the visible part of a board, `--el` for drawers, masks, `$NOW`, fixtures. Notes in `audit/harness/README.md`.
- R2 shell and panels, R3 Start/Settings/Help, R4 preview and timeline (incl. #56 zoom to range), R5 left panels, R6 export and History, Engine: all merged.

## Parity, final run (board vs app, percent of pixels that differ)
Images in /mnt/project-files/parity/R1-final/.
- Main01Layout 7.97, 02aUndoRing 7.99, 02bJoinedFolded 7.01, 02cTranscriptTab 6.79, 02dHoverLabel 8.00, 02eMovedToDone 7.99, 02fCampaignMenu 7.18, Main03Markers 6.13, Main09EmptyPanels 6.13, Main04History 5.32 (crop), Settings 6.32 (crop), Help 2.66 (crop), Start 3.1 (earlier run).
- These are not "done" numbers. The workspace numbers rose a little from the first run because the marked-range fixture now draws range, lanes and clip length that still differ from the board.

## What still differs (real, not fixture)
- R2: panel widths (300/725/300), raised bottom bar, signed-in top bar.
- R4: thumbnails need storyboards the stub lacks; lanes and clip length until the range is picked.
- R3: Settings opens the top list while the board shows the Acme campaign view; Help title row and rhythm differ, tips off vs board's on, version string.
- Fixtures still limited: stub gives every video the same title; no playable video; no live Making row.
- Board window dots are not built (real window keeps its OS frame).

## Not comparable yet
Main05EndOfVideo, 08ClipDimmed, 10PanelsMenu, 12AudioLanguages, 13FailedClip, 07Making (need a fixture per state: end card, failed row, open menus), Main11TabOverflow, Start whole-board run errors.

## What's left
1. Fixtures per board state; Settings fixture clicks into Acme campaign; Help with tips on.
2. Route the R2/R3 mismatches above.
3. Open PR items: Final Cut fields in campaign form, caption pill, end card data, Transcript lane row in Panels menu, Channel data sidebar, Videos ... menu, delete CopyBlocks/SymbolPalette, 78 `any` in main, renderer bundle over 500 kB.
4. Liam's review of the boards.

## To release
Nothing ships until Liam says. Release merges `rebuild/canvas` to main with his word.
