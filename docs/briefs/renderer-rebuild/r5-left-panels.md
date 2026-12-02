# R5 Renderer: Videos, Transcript and Markers panels (Phase 4)
Title: "Renderer: Left panels". Owner: Renderer. Starts: prep now, builds after R2 PR 1 (slot API) is in `rebuild/canvas`. Read 00-common-rules.md first.

Board: Main.dc.html (03.2.1, the left group as drawn). Decisions: decisions-current.md "Videos, Transcript and search", "Markers", "Campaign day".

- **Videos** (the switcher; one video open at a time): the open video glows Ice, "Acme · 2 waiting", hover ✕ "Done with this video", the Done · N fold with the 8 s Undo line, and pill search "Search or paste a link" (a pasted link opens that video).
- **Transcript**: timestamped lines, a Frost edge on the current line, range lines tinted, find-in-page search with the placeholder "Search, or click a line", and drag to set a range, snapping to words when word timings exist (Engine item 1; otherwise no snapping).
- **Markers** (closed by default): rows of time and words, the "Both have a range" group with Join, "Trim next flag" with N, "Clip these N", and the "Clipped · N" fold.

Replaces `TranscriptColumn` and the parts of `ClipsColumn` that belong here; delete what's replaced. One PR per panel is fine. Parity per panel against the Main board crop, with its sample data.
