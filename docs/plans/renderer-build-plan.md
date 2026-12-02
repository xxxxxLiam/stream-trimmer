# Plan: rebuild the app to the canvas (Renderer)

Status: GO, 2026-11-24 20:59 SAST. Liam said to build now, overnight, from the canvas as drawn, without reviewing the boards first; refinements come after the build. This supersedes "review first" for 03.2.1. Thread split: [../briefs/renderer-rebuild/README.md](../briefs/renderer-rebuild/README.md). Drafted 2026-11-24, from Liam's ask: "convert what is already built into what it will be now, based on the flows and designs in the canvas, using the exact designs". Planning only; no code changes. Cards: workspace board is reviewed first, then built; 11px goes to 12px (both decided 2026-11-24). Features with no approved board are kept, restyled to the new Foundation tokens and components, and redrawn later (decided 2026-11-24). All three cards are answered. Builds start only on his go.

## 1. The source of truth, and how "exact" is enforced
- **Design source:** the canvas "Clipr — Desktop App" (https://claude.ai/artifact/VuuUUNgtz1jLCnsi641XWY), frozen for this build at version 1795544735-99ab. A copy of every board's source is in `/mnt/project-files/design/canvas-snapshot-2026-11-24/project/`. Each board is HTML with inline styles, so every colour, size, gap, radius and line of copy is readable from the file. **The build copies those values. It does not re-design or approximate.**
- **Decisions:** [decisions-current.md](decisions-current.md) for behaviour. Board notes and the decision log agree as of today. If a board and the log ever disagree, the build stops and asks; it never picks one itself.
- **What gets built:** only boards marked **APPROVED** in their canvas title, plus the parts of an "UPDATED, not approved" board that its own notes mark approved, once Liam has reviewed the board and marked it approved (Liam chose "Review it first, then build" on card 1, 2026-11-24). Phases 1 and 3 to 5 wait for that review. DRAFT and old-palette boards are not built from.
- **Parity check, per screen (new, required):** for each screen, the audit harness (`audit/harness/`, real app under xvfb) loads a fixture with the board's own sample data (Acme, "Podcast #214, the long talk", Honest Version 1:12:04–1:12:46, and so on). It screenshots the app at the board's frame size (1440×900 for the workspace) and puts it beside the board's own render, with a pixel-diff overlay. A screen is done when the diff shows no differences beyond font anti-aliasing, and Liam has seen the side-by-side. Design exports the board renders; Renderer adds the fixtures. This is what "exact" means in a PR, and every Renderer PR attaches its side-by-side.
- **Values outside the tokens:** where a board uses a value that isn't on the Foundation boards, the build doesn't invent or round it. Today's are listed in section 4 for a decision.

## 2. Boards and their status (canvas titles, 2026-11-24)
| Board | Status | Builds |
|---|---|---|
| 01 Foundation: Colour, Type shape and space, Components, Logo | APPROVED | Phase 0 |
| 03.1.1 Cold start (Start) | APPROVED | Phase 2 |
| 03.2.1 Workspace (Main), with Markers, History, end card, full screen, Making row, dimmed Clip, Videos Done fold, campaign chip menu | UPDATED, not approved; "every part drawn from approved picks" | Phases 1, 3 to 5 (card 1) |
| 03.2.2 Joined sections (Segments) | fold approved, in-order list not redrawn | fold only (Phase 3) |
| 04.1 After Bank, 04.2 Import moments | APPROVED | Phase 6 |
| 04.5 Help drawer | layout APPROVED, answers updated | Phase 6 |
| 04.6 Settings drawer | APPROVED | Phase 6 |
| 04.3 Campaign menu | "Acme settings" row approved, rest old palette | row only (Phase 6) |
| 03.4.2 Final Cut handoff (EditorSettings) | per-campaign library and event approved | those fields only, inside the campaign form |
| 05.1 Keyboard (J K L, loop) | APPROVED | Phase 3 (keys), Phase 6 (Help › Keyboard shortcuts) |
| 02 Flows 1 to 7 | APPROVED | behaviour reference for every phase |
| 03.1.2 First clip, 03.2.3 Transcript, 03.2.5 Export, 03.3.x Bank, 03.4.1, 03.4.3, 03.5.x, 03.6.x, 03.7.x, 04.4, 01.5 | DRAFT / old palette | not built from: these wait for redrawn boards |
| 08 Archive (03.2.4 tabs, wordmark options, Spec, Contents) | DEPRECATED | never |

## 3. Phases (Renderer; Engine items noted where they're needed)
Each phase is one or more PRs, each with `npm run check`, tests and its side-by-side.

**Phase 0: Foundation.** Replace the old tokens in `tailwind.config.ts` and `styles.css` with the Foundation Colour board (bg #0A0D0F, panel #121619, raised #181D21, hover #232A2F, hairlines rgba(255,255,255,.08 and .14), fg #F2F5F6, fg-dim #94A0A5, disabled #8B979C, Ice #5FD8CA, Frost #B8E4EA, error #FF6363, and the named glows), the Type board (Inter bundled, 20/15/13/12, weights 400/500, tabular figures with a slashed zero, radii, the 4px steps, 44px targets, Bootstrap Icons at 16px and 1.5px), and the Logo board (mark plus the "Clipr" lockup A, `BrandMark`, app, installer and tray icons). In the same PR, update CLAUDE.md's token list and its "no wordmark" rule (the brand brief in the action plan). Components board: build its parts (buttons, split Clip, chips, rows, pill search, tabs, drawers, toggles, menus) as shared components first, each checked against the board.

**Phase 1: Shell.** Top bar per 03.2.1: window dots, campaign chip with "2 of 3 today" and its menu, plain title, and the icon-only Panels | Help | Settings with active states. Panel system: left **Videos | Transcript | Markers**, right **Export | History**, Premiere-style tab strips with + and menu, sideways overflow with no scrollbar, a Panels menu with Reset layout and Save layout, and resizable groups. A full-width bottom bar with tools, the export sentence and zoom. Replaces `AppHeader`, `ThreeColumnLayout`, `ColumnToggle`, `ColumnHandle` and `AppFooter`, and **removes `WorkspaceTabs`** (one video at a time).

**Phase 2: Cold start.** 03.1.1 exactly: logo lockup, "Only the seconds you need", the 64px link box with its Ice glow and Paste ⌘V, the No ads and No account chips, and the Downloads/Clipr folder chip. Plus its three states: link already copied, checking the download tools, and a tool that can't be fixed. Replaces `UrlBar` on this screen. Paste anywhere opens the video.

**Phase 3: Workspace centre.** Preview (`PreviewPanel`, `PlayerControls`): no Clip/Video tab, playback follows the selection, header with the time on the left and the total on the right, transport A with hover labels that carry the keys, J K L keys and ⌘L / Ctrl L, full screen with the auto-hiding bar, and the end card (Next video, Done for today, nothing waiting). Timeline (`Timeline`, `MarkBar`, `SegmentList`): header (In, Out, 22px "clip length", + section, split Clip with the where-clips-go menu and the dimmed reason on hover and focus), lanes (Transcript, Source filmstrip with unused footage dimmed, Clips with name labels and the joined bar), the fold for sections far apart, and the tools (pointer, clip, flag, hand, zoom) with zoom and Fit. Needs Engine: storyboard thumbnails (brief 1 item 4), word timings (item 1) and suggested names (item 2).

**Phase 4: Left panels.** Videos list (the switcher: open video glows Ice, "Acme · 2 waiting", hover ✕ "Done with this video", the Done · N fold with the 8 s Undo line, pill search "Search or paste a link"). Transcript tab (timestamped lines, Frost edge on the current line, range lines tinted, find-in-page search with "Search, or click a line", and drag to set a range, snapping to words). Markers tab (rows of time and words, the "Both have a range" group with Join, "Trim next flag" with N, and the "Clipped · N" fold). Replaces `TranscriptColumn` and parts of `ClipsColumn`.

**Phase 5: Right panels.** Export = the bank: the Making row (Preparing loop, "Making · 58%" on the row edge, then the Frost line and the 8 s Undo ring with "Undo · 5 s left"), "Waiting in this video" rows (name, range · length, rating, topic, tier, with the suggested next on an Ice edge), and the icon buttons with labels on hover. History: grouped by day, the row as on the board, three icon buttons, pill search with Clear filters and "12 clips". Replaces `ClipsColumn`, `DownloadsPanel` and `DownloadBar`.

**Phase 6: Drawers and dialogs.** Settings drawer 04.6 (rows and second views; no Editor row, quality row or crash switch; campaign form with Final Cut library and event when Final Cut is ticked; no clip id fields, so **remove `ClipIdPatternField`**). Help drawer 04.5 (four states, with answers from [help-content-plan.md](help-content-plan.md) as on the board, Report a problem and kept-for-later). Campaign chip menu with "<Campaign> settings". Import 04.1 and 04.2 (replaces `ImportTimestamps`). First-use tips per [first-use-tips-plan.md](first-use-tips-plan.md) (replaces `Spotlight`). **Remove `FormatQualityFields`**: no format or quality choice, always MP4 at 1080p or the highest below.

**Phase 7 (later, after redrawn boards):** empty, loading and failure states (03.6), sign-in and setup (03.5), updating (04.4), and channel data (03.7). Each waits for its board to be redrawn in the new palette and approved.

## 4. Conflicts found while mapping (cards or notes)
- **11px text on the workspace board: DECIDED.** Foundation wins (Liam, card, 2026-11-24): every 11px item on 03.2.1 (ruler times, tags, range lines, "Acme · all made") is built at 12px. Design raises them on the board before Liam reviews it, so the parity check compares 12px against 12px.
- **Sizes outside the four-size scale:** 22px for the clip length (Liam's own decision, so it's kept as a named exception) and 17px for drawer titles (Help, Settings). These go in the type tokens as named exceptions, not as new scale steps.
- **Ice tints:** the boards use Ice at 0.06, 0.10, 0.12, 0.15, 0.18, 0.25, 0.30, 0.35, 0.50, 0.60 and 0.80 alpha, and bg at 0.35 to 0.78 for overlays. Phase 0 names each one used (for example `ice-tint-12`) from the boards, so code uses a name and never a raw value.
- **Monospace:** the Type board says the app has no monospace, but Start shows "⌘V" in ui-monospace. Use Inter with tabular figures; this is a note for Design, not a card.

## 5. Current code with no approved board (DECIDED: keep, restyle, redraw later)
Liam (card, 2026-11-24): these stay in the app. Phase 0 restyles them with the new tokens and shared components only (no new layout or copy), and each gets a proper board later, in Phase 7 or when Design reaches it. The parity check does not apply to them until their board exists.
`CopyBlocks`, `SymbolPalette` (01.5 draft), `LookEditor`, `EditorHandoff` settings UI (03.4.2 partly), `ChannelExportPanel` and `DestinationSelector` (03.7 draft), `SetupChecklist` (03.5.2 draft), `YouTubeConnectModal` and `YouTubeStatusChip` (03.5.1 draft), `UpdateStatus` (04.4 draft), and `CampaignWizard` and `CampaignStart` (replaced by the campaign form?).

## 6. Order and size
Phase 0 (medium), then 1 (large), 2 (small), 3 (large; Engine items 1, 2 and 4 first), 4 (medium), 5 (medium), 6 (medium), and 7 later. Phases 2 and 6 can run beside 3 to 5 once 0 and 1 are in. Every phase is tested in the harness on Linux. Mac and Windows checks of shell details (window dots, Finder vs File Explorer wording) go to Liam's computers.
