### F-9  Report a problem: double press files two reports, the 2,000 cut can split an emoji, old note stays in the box
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Help > Report a problem. 2. Type 1,999 letters then emoji. 3. Double-click Send report. 4. Back, open Report again.
- **Expected**: One report per send; the note kept as the person wrote it or truncated visibly; a fresh box for a new report.
- **Actual**: Two pending reports are stored (one per click; both would be sent when the relay exists). The note is cut at 2,000 UTF-16 units silently (no maxlength or counter) and the stored text ends with a lone surrogate (0xD83C). Coming back to Report shows the previous note again, ready to be re-sent. Related, likely: the retry-at-launch effect lives in every open video's HelpDrawer (7 instances here), so once a relay exists each kept report would be posted once per open video in parallel (duplicate issues). Not provable here because the relay URL is empty.
- **Proof**: scripts/F/r1-report.cjs
- **Suspected file**: src/renderer/src/features/help/utils/reports.ts:23-29; hooks/useReportMutations.ts:35-60

### F-10  Corrupt or oversized saved layout can hide Preview/Timeline or crush the preview to nothing
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Seed `clipper.panelLayout` with (a) `known` listing all panels but only a left group, or (b) sizes left 560, right 560, timeline 520. 2. Launch at 1440x900, then at 1024x640.
- **Expected**: App opens usable; Preview and Timeline are not closable so they must not vanish.
- **Actual**: (a) Preview and Timeline are missing entirely (they are not in the Panels menu; only Reset layout recovers). (b) At 1440 the centre is 288 px; at 1024 and 900 wide it is 0x0 (no video), and at 900x600 the timeline takes all the height. The renderer clamps sizes only while dragging, not when rendering a saved size on a smaller window or screen. Other garbage shapes (string, array, groups null/array, duplicate or unknown ids, NaN sizes) all boot with sane defaults. Reset layout recovers all cases.
- **Proof**: scripts/F/p2-layout-corrupt-sizes.cjs; proof/F/p2-layout-output.txt
- **Suspected file**: src/renderer/src/modules/layout/utils/panelLayout.ts:131-160 (normalizeLayout, centre group); PanelWorkspace.tsx:28-65

### F-11  Symbols window is frameless with no close button
- **Severity**: minor
- **Status**: likely
- **Steps**: 1. Transcript > Copy > Symbols and phrases. 2. Try to close it with the mouse.
- **Expected**: An always-on-top window can be closed by mouse as well as Esc.
- **Actual**: Header has only tabs; Esc is the only close (handled in the main process, so it needs the window focused). I could not confirm Esc under Playwright (the window was still listed after a synthetic Esc, possibly because CDP keys bypass `before-input-event`). Also Ctrl+; opens the in-page dialog fallback instead of the real window inside Electron. Opening twice reuses one window (PASS); copy, "Copied", search and no-match work. Entry buttons are named by the raw glyph (title holds the name).
- **Proof**: scripts/F/s1-symbols.cjs, scripts/F/s2-symbols-esc.cjs
- **Suspected file**: src/renderer/src/features/symbols/components/SymbolsWindow.tsx:70-84; routes/App.tsx:418

### F-12  Open Help drawer covers the Export panel and Clip button, and Tab walks into the hidden controls
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Ctrl+/ . 2. Press Tab past the last Help row.
- **Expected**: Focus stays in the drawer or leaves to visible controls.
- **Actual**: The drawer sits over the right panel and Clip button; Tab continues into Export rows, Make this clip, Clip and Where clips go underneath, with no visible focus (17 stops with zero visible change). The Help and Videos search fields have `outline-none` with no replacement ring (the video search pill, the Help search and the report textarea show only a caret). Everywhere else the 2px Ice ring shows (53 of 54 workspace stops).
- **Proof**: proof/F/f1-focus-output.txt, scripts/F/f1-focus-ring.cjs, proof/F/help-open-covers-export.png
- **Suspected file**: src/renderer/src/features/help/components/HelpDrawer.tsx:78 (no focus containment), HelpTop.tsx:70

### F-13  At 150% and 200% text size the Preview shrinks to a sliver, then nothing
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Window at its minimum 1160x760. 2. Set zoom factor 1.5, then 2. 3. Measure the Workspace region.
- **Expected**: Large text keeps the video usable.
- **Actual**: 100%: preview 528x424. 150%: 141x171. 200% (580x380 CSS px): width 0, so no picture, while both side panels keep 300 px. Controls (Clip, menus, Settings, folder, Play) stay on screen; Help and Settings drawers overflow but scroll by keyboard to the last row; footer and drawers reachable. The CLAUDE.md claim of keyboard reach holds.
- **Proof**: proof/F/z1-zoom-output.txt, scripts/F/z1-zoom.cjs
- **Suspected file**: src/renderer/src/modules/layout/components/PanelWorkspace.tsx (side widths fixed in px, no container clamp)

### F-14  Dimmed rows fail contrast (3.1 to 3.2:1) and use opacity on text
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Workspace fixture: the "Hot Take" (made) row in Export. 2. History with a missing file. Run `scripts/F/c1-contrast.cjs` / `c2-contrast-fixtures.cjs`.
- **Expected**: CLAUDE.md: two text tiers, 4.5:1; disabled uses the `disabled` token, never an opacity modifier.
- **Actual**: Rows at opacity 0.6 render fg-dim meta text (time range, "Money", "T3", "File missing...") at 3.23:1 / 3.14:1. The Start screen's "Ctrl V" hint is opacity-70 but still 5.7:1. Everything else audited (workspace, tabs, menus, Help, Settings, drawers, sign-in) passes: no text under 12px, no colour outside the token set, nothing below 4.5:1.
- **Proof**: scripts/F/c2-contrast-fixtures.cjs
- **Suspected file**: src/renderer/src/features/clips/components (made row), downloads history row opacity

### F-15  Speed button overlaps Back 5 at narrow widths
- **Severity**: polish
- **Status**: confirmed
- **Steps**: Window 900 px wide (zoom ~130% at minimum window).
- **Expected**: Transport buttons do not overlap.
- **Actual**: "1x" is partly covered by the Back-5 button.
- **Proof**: proof/F/900x600-default.png
- **Suspected file**: src/renderer/src/features/player/components (transport row)

### F-16  Update pill has no checking/downloading state and Replay tips shows nothing while Help is open
- **Severity**: polish
- **Status**: confirmed
- **Steps**: Send `updater:status` (downloading); click Replay in Help.
- **Expected**: brief asks for update pill states; Replay "opens the panel first and shows the tip".
- **Actual**: Only `updater:ready` (restart or download) draws a pill; status pushes do nothing in the UI. After Replay the tip only appears once Help is closed (`!helpOpen`), with no sign that it worked. Help also lacks the "All tips" list and on/off switch described in first-use-tips-plan.md (the board only has Replay plus the state).
- **Proof**: scripts/F/u1-update-pill.cjs, scripts/F/t2-tips-keys.cjs
- **Suspected file**: src/renderer/src/routes/App.tsx:531

## Unverified (needs real network/Mac/Windows)
- Report relay delivery and the "Sent. Thank you." state (relay URL empty in this build).
- Real YouTube-driven tips timing ("never during a download's first seconds").
- Symbols window closing with Esc on a real desktop; always-on-top across Spaces/full screen (macOS).
- Update install, signed Mac "Get version" flow, auto-update progress.
- Screen reader speech (VoiceOver/NVDA): only the accessibility tree was checked.
- R retry key on a failed clip (not exercised).

## Passed
- Help opens focused in the search field, ArrowDown/Up and Enter work, Esc closes; the five answers are accurate to the shipped labels; synonyms for look/template/LUT, merge/stitch, dub, gray/can't, download all hit; empty, whitespace, huge query do not break; No-match shows Report a problem.
- About reads "Clipr 14.0.0", window title "Clipr" (never "YouTube Clipper").
- Report: empty, huge, Arabic/emoji notes all kept on disk when the relay is down; Copy details works.
- Tips: none on first launch, max 3 steps, seen and on/off survive relaunch, Esc and Turn off tips (by mouse) work.
- Update pill states and Symbols open/copy/search/reuse.
- Panels: Delete closes, Panels menu ticks bring panels back, Reset layout recovers all, close-all leaves a usable shell, keyboard divider resize (arrows, Home, End, Enter resets), Save layout writes `clipper.panelLayout.saved`; 10 corrupt layout shapes never crash.
- Accessibility: no unnamed interactive element in the accessibility tree across 8 states; every scrollable region is reachable by Tab and scrolls with End/PageDown; Settings, Panels, Clip and Campaign menus return focus on Esc; no text under 12px; no colour outside the shipped token set; 2px Ice focus ring on 52 of 53 workspace stops; no scrollbar visible anywhere and none counted as a defect.
