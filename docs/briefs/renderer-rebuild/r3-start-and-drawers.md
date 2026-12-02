# R3 Renderer: Cold start, drawers and dialogs (Phases 2 and 6)
Title: "Renderer: Start, Settings and Help". Owner: Renderer. Starts: prep now, builds after R1 PR 1 (tokens); use R1's shared components once PR 3 lands (until then build against the board and swap in after). Read 00-common-rules.md first.

## PR 1, Cold start (Start.dc.html, APPROVED; Phase 2)
Exactly as drawn: logo lockup, "Only the seconds you need", the 64px link box with its Ice glow and Paste ⌘V (Ctrl V on Windows; Inter with tabular figures, not monospace), the No ads and No account chips, and the Downloads/Clipr folder chip. Its three states as drawn: link already copied, checking the download tools, and a tool that can't be fixed. Paste anywhere opens the video. Replaces `UrlBar` on this screen. Parity at 1440×900.

## PR 2, Settings drawer (Settings.dc.html 04.6, APPROVED)
Rows and second views as drawn. No Editor row, no quality row, no crash switch. Campaign form: Final Cut library and event appear when Final Cut is ticked (EditorSettings.dc.html, those fields only); no clip id fields, so remove `ClipIdPatternField`. Remove `FormatQualityFields` (always MP4 at 1080p or the highest below). Hook it into the top bar's Settings icon and the campaign chip menu's "<Campaign> settings" row (CampaignMenu.dc.html, that row only).

## PR 3, Help drawer (Help.dc.html 04.5)
Four states as drawn, with answers from docs/plans/help-content-plan.md (instant search with editor synonyms, and the test that fails when an answer names a renamed control), Report a problem (sends the note plus crash details through the relay; if the relay isn't built yet, keep the report locally and retry, as decided), and kept-for-later.

## PR 4, Import (ImportDialog.dc.html 04.1 and 04.2) and first-use tips
Import replaces `ImportTimestamps`. Tips per docs/plans/first-use-tips-plan.md (pointer cards, up to 3 steps, turn-off on every tip, plus a Help switch and replay from Help); replaces `Spotlight`. Tips point at panels from R4 to R6, so add each tip as its panel lands, or list the missing ones in the PR.
