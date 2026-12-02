# Design thread handoff (2026-11-24)
Role: Design thread, Claude Design canvas only ("Clipr — Desktop App", https://claude.ai/artifact/VuuUUNgtz1jLCnsi641XWY). Never touch repos. Liam is "Liam"; he reviews one design at a time.

## Rules to keep (Liam, standing)
- EVERY design is shown DRAWN (3 PNG options inside the full layout, decided part outlined dashed Ice) before he approves. He said I was slacking: do not put a text-only card for anything visual. Audit first (kept/dropped, reasons), cite ICP (docs/plans/icp.md) and Tim Gabe ids (TG-0385, 0397, 0367, 0296, 0045, 0381, 0380, 0392). Memory: design-procedure-every-screen, design-parallel-helpers.
- Follow the UX flows (plans/flow-*-decisions.md). Main agent works only on the design he is reviewing; every other job goes to a background helper that never publishes or decides.
- Every question is a card (2-4 options, one recommended). Update the canvas only after his tap. Log each decision in docs/plans/workspace-decisions/index.md.
- This thread hit the 96-attachment cap. Newest sheet reuses design/options/workspace-footer-slim.png (Final Cut options). A new thread has fresh slots.

## Approved today (all in workspace-decisions.md)
Markers C, Transcript A, logo lockup A, first-use tips B (dotted ring), Next video / Done for today A, Nothing-waiting end card A, audio languages (now in the footer), Clip disabled B + keyboard focus A, full screen A, Settings drawer C + views, Help C, Export panel name, Clip/Video tab REMOVED (preview follows selection), footer = "Makes 2 clips [Original + ES] to [folder]" (Audio only with dubs, no MP4/1080p), editor only in the Clip menu, Undo 8 s, clip id fields dropped, transcript search arrows, J K L + Cmd/Ctrl L loop, transcript intro "Click a line to jump there.", (Final Cut library/event: the Settings-section pick was SUPERSEDED, see below.)

## Redraw for visual re-check (decided on text-only cards; Liam asked to see them drawn)
Undo 8 s ring, joined-clips sample gap (Segments; the card was never answered, so nothing is logged: redraw both gaps and ask), clip id removal (Campaigns board), transcript intro, J K L (Keyboard board).

## Still open
- FIRST DESIGN FOR THE NEW THREAD: Final Cut library and event are per campaign (Liam, in words). Draw 3 options (A fields in the campaign's own settings view + 'Campaign settings' in the top-left campaign menu, B library/event shown in the campaign menu, C one library in Settings and event auto-named after each campaign). Draft: /tmp/w/fc2.py (fix the quote SyntaxError at the sts= line, then run with node ft7.js pattern from ft6.js). Show drawn, then card. The helper that was adding a global section reverted; nothing from it is on the boards.
- Segments sample gap (9 min vs 38 s): the card was never answered. Redraw both on the Segments board and ask.
- Bank clip-row panel placement and open-video tab strip (not in the approved workspace): helper notes only; draw options first.
- Audit items Liam did NOT reopen: panel system, five tools, History tab, filmstrip (he chose none). Audit file: docs/plans/approved-audit/index.md. Findings 4 and 5 went to Planning via coordinator.
- Foundation Components board: draft sheet design/options/foundation-components-draft.png synced; Liam never answered the layout-confirm card. Build the board after he confirms.

## Helpers in flight when this was written
None running. EditorSettings board still titled "After cutting" with the old editor chips (to fix after the per-campaign decision).

## Local only, NOT published (platform check blocked the publish after v86)
All of these exist only under R = /tmp/claude-0/-home-user/4608c22f-889c-5921-b9e1-12b9425f0965/scratchpad/artifact-files/ea22e584-d845-4276-a8e5-8e18cc223879/project (may be gone if the container resets): Start/CoverPage/FoundationLogo (lockup), FirstUseTips, Settings, Help, Main (Workspace 03.2.1, h ~13469, rebuilt by /tmp/w/final3.py), Transcript intro edit, clip-id removals (CampaignMenu, Campaigns, Handoff, SetupChecklist, Critique, WorkspaceAtVolume, EmptyStates), EditorSettings, ChangelogPage, canvas.json. Publish needs Liam to TYPE a line naming the canvas publish; a card tap does not clear the check. Never work around it. Read the live artifact first and merge, never force.
If R is lost: rebuild Main from final3.py in /tmp/w if present, else from the decision log.

## Update from "Design: Overhaul canvas 2" (2026-11-24 12:30 UTC)
- Decided on drawn cards: Final Cut per campaign A, joined far-apart C (fold), Undo ring A, new-campaign form A, transcript hint B (search placeholder "Search, or click a line"). All logged in docs/plans/workspace-decisions/index.md. J K L key-learning card open (sheet design/options/workspace-keys-jkl.png).
- Pending canvas edits (NOT published, platform check needs Liam's typed publish line): /mnt/project-files/design/canvas-pending/project/ (CampaignMenu, EditorSettings, FlowBreaks, ChangelogPage, Settings [new board], Help [rebuilt], Segments, FirstClip, Transcript, WorkspaceAtVolume, canvas.json). Publish with root=/mnt/project-files/design/canvas-pending after re-reading the live canvas.json and merging.
- Sheet generators (Python + Playwright, full-layout mock): /mnt/project-files/design/src/sheets/ (gen.py base, gen2..gen6, shot.js: node shot.js <abs html> <dsf> <out.png>).
- 16:20 SAST: canvas v89 live. Published v87 (Settings, Help, Final Cut per campaign, Segments fold, transcript hint, status in every title), v88 (cover legend APPROVED/UPDATED/DRAFT, changelog), v89 (Main rebuilt to one-video-at-a-time model; old Main saved at design/canvas-pending/Main-v88-before-rebuild.dc.html). Liam gave standing permission (typed, 14:42) to update the canvas with everything he approved and to show status in titles. Open card: Components board layout (sheet design/options/foundation-components-layouts.png, B recommended). Not yet redrawn on Main: Markers tab, History tab, Clip menu, end card, full screen.

## Update 24 Nov ~16:45 UTC
- Import drawer fully APPROVED (flagged A, opens A via ⌘V + Export + menu, after-bank A). Canvas v91: 04.1 "After Bank 4 moments · APPROVED", 04.2 "Import moments · APPROVED" (built by build_import.py in scratchpad; ImportDialog moved to x1520, CampaignMenu/UpdateFlow/Help +440).
- History row A APPROVED (sheet workspace-history.png). Not yet on canvas (Main board).
- Open card: Markers clipped-flag look (sheet workspace-markers-clipped.png, gen18.py; A fold recommended).
- Still not redrawn on Main: Clip menu, end card, full-screen preview, Preparing states, dimmed Clip.

## Update 24 Nov ~17:55 UTC
- Canvas v92: Main (03.2.1) now 7928 tall with Markers, History (final), end cards, full screen, Preparing + Clip menu, dimmed Clip sections; screens page boards below shifted +5363. Generator: scratchpad/build_main.py (copy of file in design/canvas-pending/project/).
- Helper-flagged small ambiguities (not asked yet): Markers row status words vs time+words only; Trim next flag filled vs outlined; end-card "Open the bank" label now that the bank is Export; whether Clip's arrow half stays usable when Clip is dimmed.
- Full screen was re-asked by mistake and its sheet overwritten; restored from log (gen20.py). Rule saved in memory: check decision logs before drawing.
- Open card: sign-in ask placement (signin-where.png, gen21.py; A footer recommended). Then propose retiring SetupChecklist 03.5.2.

## Update 24 Nov ~18:55 UTC
- Canvas v97: laid out to Liam's structure research (pages 00-08, 80px gap, status in titles; layout script design/src/sheets/relayout.py, title overrides in scratchpad lay/titles_extra.json). Workspace split into 19 boards 03.2.1-03.2.19 (build_main.py split mode), all text >=12px; old Main archived. Copy blocks A on canvas as 03.7.1 (build_copy.py).
- Open cards: approve 19 workspace boards; Symbols placement (sheet symbols-palette.png, gen30, adds a 4th "Symbols and phrases ›" line to the Copy menu); Channel data placement (channel-data.png, gen31).
- Still open: 5 key conflicts on 05.1 (R, B, M, N, paste); Failures board's disk-full / can't-download sentences are Claude's wording, not approved; History empty sentence is a placeholder.
- 25 Nov: Editor layout A approved and published (v102): boards 04.3.1–04.3.3 (EditorLayout1Closed/2List/3Templates, generator scratchpad build_layout.py), CampaignMenu Event now "Export". Rule: tree rows one line, ellipsis, kind labels drop under 300px.
- 25 Nov: canvas v110, every board APPROVED (62) or REFERENCE/DEPRECATED; 00.2 "What's left" lists 14 items still to design.
