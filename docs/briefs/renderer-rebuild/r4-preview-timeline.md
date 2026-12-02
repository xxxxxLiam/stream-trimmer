# R4 Renderer: Preview and timeline (Phase 3)
Title: "Renderer: Preview and timeline". Owner: Renderer. Starts: prep now, builds after R2 PR 1 (slot API) is in `rebuild/canvas`. Read 00-common-rules.md first.

Boards: Main.dc.html (03.2.1, built as drawn, including full screen and the end card), Segments.dc.html (the fold only), Keyboard.dc.html (J K L, loop). Decisions: decisions-current.md "Preview", "Timeline", "Making clips".

## Preview (`PreviewPanel`, `PlayerControls`)
No Clip/Video tab, playback follows the selection. Header: time on the left, total on the right. Transport A with hover labels that carry the keys. J K L and ⌘L / Ctrl L loop. Full screen with the auto-hiding bar. End card: Next video, Done for today, nothing waiting.

## Timeline (`Timeline`, `MarkBar`, `SegmentList`)
Header: In, Out, the 22px clip length (`text-cliplength`), + section, and the split Clip button (Clip, and "Clip and open in <editor>", where the editor is chosen only in this menu: Premiere Pro, Final Cut Pro, DaVinci Resolve, CapCut, no default), with the dimmed reason shown on hover and focus. Lanes: Transcript, Source filmstrip with unused footage dimmed, and Clips with name labels and the joined bar. The fold for sections far apart (joined fold C). Tools pointer, clip (scissors: click a start, then an end; it only marks), flag, hand and zoom, with zoom and Fit, sharing state with the bottom bar R2 builds.

## Engine data
This needs the Engine thread's items: word timings (snapping), suggested names, storyboard thumbnails (docs/briefs/engine-brief-1.md, items 1, 2 and 4). Use the Engine API where it's merged. Where it isn't, build against a typed interface with a fixture, and fall back as decided: no word timings means no snapping, no thumbnails means a plain Source lane, no name means a time-based name. List what's still on fixtures in the PR. Not verified against real YouTube.

Split into PRs as fits (for example Preview, then the Timeline header and lanes, then tools and the fold), each with parity at 1440×900 using the Main board's sample data (Acme, "Podcast #214, the long talk", Honest Version 1:12:04–1:12:46).
