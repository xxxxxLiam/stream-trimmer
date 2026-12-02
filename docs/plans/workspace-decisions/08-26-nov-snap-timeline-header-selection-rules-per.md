## 26 Nov: Snap, timeline header, selection rules, per-section delete (Design: Overhaul canvas 2)
- Snap (Liam picked card B): a toggle pill in the timeline tools row, magnet + word "Snap", Ice outline when on, behind a hairline after the six tools. On = handles snap to the transcript; off = free by seconds, tenths, then frames when zoomed in. It stays on while another tool is active. Boards 03.2.1, 03.2.32 (drag label).
- Dragging a handle shows a label above it with the exact time (magnet beside it when snapped) and a pill with the length (e.g. "0:39 long"). Esc while dragging puts the edge back (drag cancel only).
- Timeline header: playhead time centred in the tools row (1:12:30); tool buttons 36px tall in a 45px row (no fill touches the edges), row padding 8/10; ruler lane 26px (8px air above labels); Source lane 68px (was 76 before the ruler grew). Zoom: auto zooms out once when a second section joins; the slider keeps working down to frames.
- Selection rule (Liam): a selection is removed ONLY by the trash, the section x chips / section trash, or when Clip finishes. Clicking the timeline only moves the playhead; Esc and click-on-empty-timeline do NOT clear it.
- Per-section delete (Liam): each section of a multi-section clip has its own trash, same style as the clip trash, 32px just outside the section's right edge; when the next section starts within 44px it moves inside its own bar (22px, same icon/fill). Deletes only that section; deleting the last clears the clip. Board 03.2.50 Main18SectionDelete (DRAFT, awaiting Liam).

## 26 Nov: Select mode and duplicate imports
- Select mode (Liam picked A on a card): entry is "Select moments" in the Export panel's ⋯ menu (no Delete all item, no Select pill). Select mode: checkbox on every waiting card, "Select all" row on top (dash when partly ticked), "N selected", Done; Delete N bar at the bottom (error outline); one confirm "Delete N moments? … cannot be undone", made clips untouched. History untouched. Board 03.2.51 Main19BankSelect, sheet design/options/select-dup.png.
- Duplicate imports (drawn in the same sheet, not separately picked): a row on the same video whose in and out are each within 2 s of another row or of a card in Export joins a "Duplicates" group in the Import drawer (Frost dot, not red; "Duplicate: same range is already in Export" / "Near duplicate: N s from X"). Actions: Skip (Ice, drops it) or Keep. A kept card shows "Same range as X. Adjust it in the timeline." until its range changes. Board 04.2.2 ImportDuplicates (CHANGED BY CLAUDE).

## 26 Nov: Bank card, sort and filter (Liam picked A on a card)
- Bank card drops the timestamps line (click a card and the timeline shows them). Line 1: name + rating. Line 2: topic badge, tier badge, length. Card is ~5px shorter than the old two-line row; replaces the row on 03.2.47/03.2.48.
- Sort: rating, highest first by default (named in the list header "Rating, high to low"); also rating low to high, order in the video.
- Filters: a Sort and filter button (sliders icon) beside the pill search opens one panel: Sort by, Topic chips, Tier T1-T3, Rating Any/7+/8+/9+, Reset. Active filters appear as pills in the search field with a quiet "N of 38" count. Tier (topic history) and rating (script quality) are independent. Search itself unchanged. Board 03.2.52 Main20BankFilter; sheet design/options/bank-filter.png.
- Spacing pass (26 Nov, Liam: no congestion): bank card padding 6px 8px, badge row 3px under the name; sort/filter panel section labels 12px above and 6px below; duplicate rows 64px with shorter reasons ("Same range as one in Export", "N s from X"); kept-card note "Duplicate. Adjust it in the timeline."

## 26 Nov: Panel header + and ⋯ (Liam decided in words; no options)
- A + shows only where it adds something to that panel: Videos + focuses the top YouTube link field ("Add a video"); Markers + adds a marker at the playhead ("Add a marker"); Export + is "Add a moment"; Transcript and History have no +. General actions live in ⋯ (Export ⋯: Import moments ⌘V, Select moments; Import moments leaves the + menu).
- No adding or moving panels between areas; the layout is fixed. Panel RESIZING stays exactly as it is.
- The top-right Panels icon is hidden for now (broken; may return later), not deleted. Board 03.2.15 Panels menu is ON HOLD.
- Error is never a fill (CLAUDE.md): the Select-mode confirm "Delete N" is the normal raised button fill with a 1px error border and error text; the bottom Delete bar is the same outline style. Board 03.2.51 marked CHANGED BY CLAUDE.

## Code protection (Liam, 26 Nov, card)
Shipped builds are hardened with option B: main and the engine are minified and obfuscated, and the renderer is minified. Electron fuses: RunAsNode, NODE_OPTIONS and inspect off, OnlyLoadAppFromAsar on, asar integrity on. No source maps ship; they're kept privately for each release to decode crash stacks. Plan: docs/plans/code-protection-plan.md.

## 26 Nov: Export + correction, Undo/Redo, fixed panels (Liam)
- The Export + opens the add/import menu: "Import moments ⌘V" and "Add a moment" (+ means add to this panel, and adding a moment is importing). Not in the ⋯ menu. Videos + focuses the link field, Markers + adds a marker.
- Export ⋯ menu: Copy as text (count), Save as .txt…, then Select moments. Panels are fixed, so Close / Move / Reset layout / Save layout are gone from ⋯ (History ⋯: the two copy items only). Resizing stays.
- Undo and Redo: two 36px icon buttons in the timeline tools row after Snap and a hairline, Bootstrap arrow-counterclockwise / arrow-clockwise, tooltips "Undo (⌘Z)" / "Redo (⇧⌘Z)"; Redo uses the disabled colour when nothing can be redone, and the shortcuts work. Boards: 03.2.1 and every board with the tools row.

## 26 Nov: Hold to delete moments, no layout saving (Liam, in words)
- Deleting MOMENTS is press and hold for 3 seconds, no confirm dialog: select-mode bar "Hold to delete N" (error outline and text, neutral sweep fills left to right, "Keep holding"; let go early = nothing deleted) and the waiting-row ⋯ item "Hold to remove". All other deletes keep "Click again to confirm" (it may become the single pattern later). Boards 03.2.51 and 03.2.30.
- Save layout and Reset layout are removed everywhere; the only layout change that stays is resizing panels (moving panels is also gone for now). Board 03.2.15 Panels menu is ON HOLD.
- Start page after the workspace exists: a way back without re-pasting is on a card (Home icon left or right in the top bar, "Back to <video>" pill on the start page). Pasting a link already in Videos opens it, never duplicates.
- Home (Liam picked A on a card, 26 Nov): a Home icon (Bootstrap house, 44px) at the far left of the workspace top bar, between the window dots and the campaign chip; it opens the start page without closing anything (videos, bank, open video stay). The start page then shows one "Back to <open video>" pill (Ice outline, arrow-left) in place of the No ads / No account chips. Pasting a link already in Videos opens that video, never adds a duplicate. No Home icon and no Back pill on a fresh install (cold start, 03.1.1). Board 03.1.3 StartHome (DRAFT).

## Locations in Final Cut (Liam, 26 Nov, in words + card)
With a location active, Clip saves only to the location's folder: no editor project, no forced dub step (dubs stay optional). From History or Export, "Add to Final Cut" imports location clips by reference into a library picked on every Add to Final Cut (Liam, in words, overriding his card pick "chosen once"); the storage location stays the same. They land in event "Assets", with a keyword collection per location. Plan: docs/plans/download-locations-plan.md.

## 26 Nov: Add to Final Cut on location clips (Liam picked A)
- "Add to Final Cut" is an item in the row's ⋯ actions (pill with the other actions) on location clips in History and Export; no always-visible button. Mac only, hidden when Final Cut is not installed.
- Several at once: panel ⋯ → "Select clips", tick rows, one bottom bar "Add to Final Cut N" (Ice fill).
- After adding the row says "In Final Cut" (Ice check) for 2 s, then quiet; ⋯ then shows it greyed. Duplicates skipped.
- Library picked on EVERY add (native picker starting in last folder used); no "Assets library" settings row. Lands in an "Assets" event, keyword collection per location.
- Clip arrow menu while a LOCATION is active: static line "Saves to Clipr <location name>" replaces the editor items; Audio row stays if the video has dubs.
- Sheet: design/options/add-to-final-cut.png (DRAFT, canvas board not yet published).

## 26 Nov: Campaign-switch warning (Liam picked the dialog, A)
- First time a video from another campaign is opened: dialog "Switch to <campaign>?", one line naming the video, its campaign and the active one; Cancel (outline) / "Open in <campaign>" (Ice fill); "Don't show this again" tick. After one Open or the tick, it only switches. Never red. Board 03.2.54 Main22CampaignSwitch (v155).

## 26 Nov: Sign-in prompt when YouTube refuses (Liam picked A)
- Download refused (no downloadable format): the clip's row in Export says, in red text, "YouTube gave no downloadable version." then "Signing in often fixes this, and the transcript too. Your range is kept." Buttons: Sign in (Ice pill; opens the approved Help sign-in page), Try again (plain).
- Transcript refused: the Transcript tab shows centred "YouTube wouldn't share the transcript." (red text), "Signing in often fixes this, and downloads too.", same two buttons.
- After a sign-in lands: the row says "Signed in. Trying again…" with the sliding Ice line and retries by itself. Try again repeats without signing in. Never a red fill. Board 03.2.56 Main24SignInPrompt; sheet design/options/signin-prompt.png. Not verified against real YouTube.

## 29 Nov: Transcript lane when zoomed out (Liam picked B, 05:10 UTC)
- Sheet design/options/transcript-lane-zoomed-out.png (src design/options/src/transcript-lane-zoomed-out.py). The Transcript lane gets one cell per Source thumbnail, aligned to the tile. Each cell shows the line spoken at that tile's centre time, clamped to two lines (lane 44px). Hover shows the whole line. Zooming in adds thumbnails, so more cells; once a line is wider than its tile, the lane shows today's time-aligned lines. The cell holding your range is tinted Ice. Kept: plain "Transcript" label, Ice range tint, hover line. Dropped: per-cell timestamps, speaker names, click-to-jump in the lane. Plan: docs/plans/transcript-captions-plan.md.
- Caption format (Liam picked "Your own caption template", 29 Nov 05:10 UTC): captions go into the Final Cut project as copies of one caption title from an export Liam uploads (e.g. Glow Caption). Only the words change. This replaces the ICP line "captions out of scope": Clipr hands Final Cut timed words in his own template and never becomes a caption editor.
- Caption word rule (Liam picked A, 29 Nov 05:11 UTC): the character limit (default 16) is the ceiling; a caption normally holds up to the word limit (default 3); a 4th word joins only if the caption still fits the character limit; a single word longer than the limit stands alone. Breaks come early at sentence ends, commas and pauses.
- Caption settings (Liam picked A, 29 Nov 05:15 UTC; sheet design/options/caption-settings.png, src design/options/src/caption-settings.py): a Captions section on the campaign's Final Cut Pro page under Timeline: switch (off by default); caption style list (saved styles, "Upload a new caption style...", same pattern as Your look, with "Found: Glow Caption, Avenir Next Condensed" and "How to make this file"); Characters (16) and Words (3) steppers side by side; an example line split into chips showing what the limits do.
- Built (Renderer #322, 29 Nov): canvas board 03.2.57 "Transcript lane, zoomed out" published (canvas v159, row 03.2 after 03.2.56). Drawn from the build: 2-hour video at Fit, one cell per thumbnail, two lines, picked cell tinted Ice, 44px lane.

## 29 Nov: Timeline zoom feel (Liam picked A, 05:33 UTC)
- Sheet design/options/timeline-zoom-feel.png (src design/options/src/timeline-zoom-feel.py). Keep − slider + Fit as approved on 25 Nov; fix the feel underneath: even log steps (×1.5 per press), eased 150 ms, pinch proportional to the gesture (summed per frame), pinch at pointer / − + on playhead, stops at Fit (past-Fit range removed), closest zoom about 3 s so frames are reachable. Plan docs/plans/timeline-zoom-plan.md; brief docs/briefs/renderer-timeline-zoom.md. Cmd +/− picked: zoom the timeline (Final Cut habit), Shift+Z fits; app size stays in the View menu without those keys (05:33 UTC).
- Built (Renderer #329, 29 Nov): canvas board 03.4.4 "Captions in Final Cut" published (canvas v160, next to 03.4.2): Captions switch under Timeline, off and on states. Drawn from the coordinator description, assumptions: "How to make this file" link stands for the steps, "6 to 40" and "1 to 6" shown under the steppers.
