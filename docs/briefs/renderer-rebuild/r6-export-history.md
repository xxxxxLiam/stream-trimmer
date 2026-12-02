# R6 Renderer: Export (the bank) and History panels (Phase 5)
Title: "Renderer: Export and History". Owner: Renderer. Starts: prep now, builds after R2 PR 1 (slot API) is in `rebuild/canvas`. Read 00-common-rules.md first.

Board: Main.dc.html (03.2.1, the right group, the Making row, the Undo ring and the History tab as drawn). Decisions: decisions-current.md "Making clips", "Export and History (right panel)".

- **Export = the bank**: the Making row (Preparing loop, "Making · 58%" on the row edge, then the Frost line and the 8 s Undo ring look A with "Undo · 5 s left"). "Waiting in this video" rows show name, range · length, rating, topic and tier, with the suggested next on an Ice edge. Icon buttons with labels on hover.
- **History**: grouped by day, rows as drawn, three icon buttons, pill search with Clear filters and the "12 clips" count.

Replaces `ClipsColumn`, `DownloadsPanel` and `DownloadBar`; delete them once nothing uses them (coordinate with R5, which takes the Markers parts of `ClipsColumn`). Parity per panel against the Main board crop, with its sample data.
