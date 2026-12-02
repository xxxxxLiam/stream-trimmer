# Area F (run 2): Help, tips, panels layout, accessibility (rebuild/canvas @ 150c05f)

## Scope covered
Inventory 3.F plus section 5 area F: one top bar and one tips host, tips (keys stay in the card, finish on the real action, Skip step, Turn off tips, replay from Help), Help (focus in/out, trap, search synonyms, Shortcuts versus real handlers, Report a problem through `sendReport`), panels (move between groups by drag and menu, mouse resize saved, fit to window, zoom cap, Preview/Timeline can't be lost, corrupt layouts), midnight count, Symbols window close and Esc, accessibility pass (keyboard core loop, focus rings, names, scroller reach, 150/200% zoom, contrast, size, opacity).

## How I ran it
Worktree /home/user/audit-wt/area-F at 150c05f, stub-F, Workspace fixture (7 open videos) under xvfb, one app at a time. Run 1 scripts re-run (copied to scripts/F/), new scripts n1..n8 (scripts/F/n*.cjs). Outputs in proof/F/. Zoom keys through the OS (xdotool) were not possible (not installed); CDP key events bypass main's before-input-event.

## Run 1 findings
| ID | Verdict | Notes |
|---|---|---|
| F-1 seven Help buttons | **fixed** | 1 Help, 1 Settings, 1 Panels, 1 chip, 1 header with 7 videos open (n2). Tab order is Panels, Help, Settings (stops 27-29), but the whole top bar still comes after Preview/Export/timeline/footer (polish) |
| F-2 tip steals Enter/arrows | **fixed** (see F2-1 for the leftover) | Enter on Panels opens it; Enter/Right in a field do nothing to the tip; Enter on Turn off tips turns tips off; Esc in a menu leaves the tip (n2, t3) |
| F-3 finish on the action, Skip step, "Cut" copy | **fixed** | I, O, Ctrl+Enter each advance (I and O with focus on Settings); Skip step shown on steps 1-2 only; step 3 reads "Clip saves it as its own file". The click route (#ui-mark-out) was not provable: click timed out in my run (unverified) |
| F-4 focus lost on Help close/view change | **fixed** (polish note F2-5) | focus lands in search on open, on the heading when a view changes, on the Help button after Esc or toggle |
| F-5 search misses | **partly fixed** | cookies, sign in, 1080p, login, undo, look, esc, enter, space, ctrl, cmd now find answers. Still no answer for transcript, speed, quota, layout, panels, fit, slow (see F2-4) |
| F-6 shortcuts list vs handlers | **partly fixed** | Ctrl/Cmd+B removed from the list, Shift N, R, Ctrl R, Ctrl ; added. Every listed key pressed and works (n4, k1). Still unlisted: Ctrl 1-9, Ctrl Tab, Ctrl W/T/Shift T, Ctrl F, N. New: Export empty state still says "press Ctrl B" (F2-2) |
| F-7 panel can't change group | **fixed** | drag Export onto the left strip works (p1), menu item "Move History to Left panels" works, Alt+arrows reorder, closing/reopening via Panels menu keeps ticks right |
| F-8 resize not saved | **fixed** | drag to 448 saved and restored on relaunch (p2) |
| F-9 report double press / emoji / old note | **fixed** (polish F2-3) | double click queues 1 report, cut at 1999 keeps the emoji whole (no lone surrogate), box is empty on return, `pendingReports` gone from settings, queue is `pending-reports.json` in userData (n1) |
| F-10 corrupt layout hides Preview/Timeline | **partly fixed** | all garbage shapes and previewInRight boot with Preview and Timeline (p2). Huge saved sizes now clamp the width to 388, but see F2-6 for the height |
| F-11 Symbols no close | **fixed** | Close button (32x32, no-drag, title "Close (Esc)") closes it; Esc in the search field closes it (n6). Ctrl+; inside Electron still opens the in-page dialog (as before; not a defect found) |
| F-12 Help covers Export, Tab walks under | **fixed** | 40 Tabs and 10 Shift+Tabs never leave the drawer; search and textarea show a 2px frost ring; Videos search shows a visible change on focus |
| F-13 zoom crushes preview | **partly fixed** | Ctrl/Cmd + is capped at 720 css px (not provable by key here), but View > Zoom In bypasses the cap (F2-7) |
| F-14 dimmed rows contrast | **fixed** | no failures across 25 fixture states; audit proven able to fail (sanity element caught) |
| F-15 speed over Back 5 | **fixed** | transport row three columns; 900-wide shot no overlap in z1/p2 sizes |
| F-16 update pill states / replay feedback | **still broken (polish)** | status "downloading" still draws nothing; Replay with Help open shows no tip until Help closes (n2). Pill itself (restart, get version) works |

## User stories (all in the Workspace fixture unless noted)
1. First launch, no settings: no tip. PASS.
2. Returning clipper, 7 videos open, tips on: one card, I then O then Ctrl+Enter with focus on Settings; export tip follows; seen saved. PASS.
3. Types in the Videos field with a tip up, presses Enter/Right: tip does not move; Panels via Enter opens. PASS.
4. Skip step, ArrowLeft/Right in the card, Esc, Turn off tips by mouse. PASS for the card. **F2-1**: switching to another open video shows tips again (v3b, screenshot).
5. Replay tips from Help: Help stays open, tip shows after closing. PASS (polish F-16).
6. Help from Settings with Ctrl+/: Tab/Shift+Tab trapped, Esc returns focus to the Help button. PASS (F2-5).
7. Searches: cookies, sign in, 1080p, undo, look. PASS. layout, panels, zoom, speed, transcript. **F2-4**.
8. Report a problem: 1,999 letters + emoji, double click, back, again, empty note, note with secrets (home path and email redacted). PASS; F2-3.
9. Panels: drag Export to the left, move by menu, Delete closes, Panels menu ticks, close everything, Reset, keyboard resize, mouse resize, Save layout. PASS.
10. Corrupt and oversized layouts at 1440x900, 1160x760, 900x600. Mostly PASS; F2-6.
11. App open past midnight (fake clock 6 s before 00:00, 2 clips today): chip goes "2 of 3 today" to "0 of 3 today" with no focus or click. PASS (n5).
12. Symbols: open twice (one window), copy symbol and phrase, search, Close button, Esc. PASS.
13. Zoom 150% / 200% at the minimum window; Help and Settings drawers reach their last row by keyboard; Clip, menus, Settings, folder, Play stay on screen. PASS (preview 388x171 at 150%).
14. Press Ctrl+B because the empty Export says so. **F2-2**.

## Findings

### F2-1  "Turn off tips" turns tips off in one video only; the other open videos show tips again
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Seed `clipper.tips.on: true`, Workspace fixture (7 videos). 2. Click "Turn off tips". 3. Open "Founder story, part 2" (or Ctrl+2).
- **Expected**: decisions-current.md / first-use-tips-plan: Turn off tips stops tips.
- **Actual**: saved `tips.on` is false, but the other video's controller kept its own `on` state and shows "1 of 3" at once. Relaunch hides it. A clipper with several videos open has to turn tips off again per video.
- **Proof**: proof/F/v3b-tips-off-other-video.txt, proof/F/tip-back-in-other-video.png, proof/F/n2-tips.txt
- **Suspected file**: src/renderer/src/features/tips/hooks/useTipsController.ts:26-45 (state per hook, one hook per open video)

### F2-2  Empty Export tells the clipper to press Ctrl B, which does nothing
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Open a video with nothing in Export. 2. Read "Nothing waiting. Mark a part and press Ctrl B to save it for later". 3. Mark a range and press Ctrl+B.
- **Expected**: Hints name keys the app handles (run 1 F-6 removed Ctrl+B from Help for this reason).
- **Actual**: no handler for B anywhere in the renderer; the bank does not change (k1: "bank changed after Ctrl+B: false"). The Help list was fixed, this sentence and its KeyChip were not.
- **Proof**: proof/F/n4-shortcuts.txt (hint text), /tmp run k1 output in this report; scripts/F/k1-shortcuts.cjs
- **Suspected file**: src/renderer/src/features/clips/components/ExportPanel.tsx:65, features/clips/utils/exportRows.ts:70

### F2-3  Report a problem: no counter or limit shown at 2,000 characters; an empty report can be sent
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Help > Report a problem. 2. Paste 3,000 characters, Send. 3. Clear the box, Send.
- **Expected**: a visible limit or the note kept as written; no empty report.
- **Actual**: the box has no `maxlength` or counter and the note is cut silently (cut is now emoji-safe). An empty note queues a report that has only "Reported from Help".
- **Proof**: proof/F/n1-report.txt
- **Suspected file**: src/renderer/src/features/help/components/HelpReport.tsx

### F2-4  Help search still has nothing for transcript, speed, quota, layout, panels, fit; "lut" finds "sign in"
- **Severity**: polish
- **Status**: confirmed
- **Steps**: Help, type each word.
- **Expected**: help-content-plan: search covers the questions a clipper asks; the new Final Cut "Layout" row should be findable by "layout".
- **Actual**: "No answer for that yet" (only Report shows). The Final Cut answer does not mention layouts. Substring matching makes "lut" and "look" also list "How do I sign in for 1080p?" (matches "resolution"). The Undo answer says "5 seconds" but the ring is 8 s (decisions-current.md; the row shows "Undo · 6 s left" 2 s after clipping).
- **Proof**: proof/F/h1-help-search.txt, proof/F/n3-help.txt, proof/F/n4-shortcuts.txt
- **Suspected file**: src/renderer/src/features/help/utils/helpContent.ts:98-108, helpSearch.ts:23

### F2-5  Esc from Help sent focus to the Help button, not the control it came from
- **Severity**: polish
- **Status**: confirmed
- **Steps**: focus Settings, Ctrl+/, Esc.
- **Expected**: focus returns to where it was.
- **Actual**: lands on Help. Reasonable, no loss. Settings and menus restore to their opener.
- **Proof**: proof/F/n3-help.txt
- **Suspected file**: src/renderer/src/shared/hooks/useDrawerFocus.ts:42-54

### F2-6  At small windows a saved oversized timeline still leaves Preview 0 high
- **Severity**: minor (only reachable by hand-editing or shrinking the window; the app minimum is 1160x760)
- **Status**: confirmed
- **Steps**: seed panelLayout with sizes left 560, right 560, timeline 520, known all; launch at 900x600 (or 1160x760).
- **Expected**: Preview cannot be crushed (fit to window).
- **Actual**: width is clamped (388) but at 900x600 Preview is 388x0 and at 1160x760 388x101; timeline takes the rest.
- **Proof**: proof/F/p2-layout-corrupt-sizes.txt, proof/F/v5-layout-big-to-small.txt
- **Suspected file**: src/renderer/src/modules/layout/components/PanelWorkspace.tsx (timeline height not clamped to the window)

### F2-7  View > Zoom In goes past the zoom cap
- **Severity**: minor
- **Status**: confirmed for the menu route; key chord not provable here (unverified)
- **Steps**: 1160x760 window, click View > Zoom In 6 times (script triggers the menu item).
- **Expected**: zoom stops at 720 css px (zoomLimit.ts).
- **Actual**: factor 1.73, 671 css px, Preview 388x104. The cap hooks only the key chord and `zoom-changed` (mouse wheel), not the menu role. The cap also means 200% text is unreachable at the minimum window (1160 / 2 = 580 < 720); a person who needs 200% must widen the window.
- **Proof**: proof/F/n6b-menu-zoom.txt
- **Suspected file**: src/main/modules/windows/windows.ts:109-124

### F2-8  Opacity on text remains in two places
- **Severity**: polish
- **Status**: confirmed
- **Steps**: Start screen: "Ctrl V" chip is `opacity-70` on Ice (5.68:1, passes). Update pill "downloading" state still missing (F-16).
- **Expected**: CLAUDE.md: no opacity-dimmed text.
- **Actual**: passes contrast but breaks the rule.
- **Proof**: proof/F/n7-contrast.txt
- **Suspected file**: Start screen paste hint (SPAN.text-meta opacity-70)

## Unverified (needs real network/Mac/Windows)
- Ctrl/Cmd + key chord against the zoom cap (no OS-level key injector here; CDP bypasses before-input-event).
- Real relay delivery of reports (relay not deployed); only the queue file is proven.
- Click-completion of a tip step by clicking #ui-mark-out (my click timed out; key routes proven).
- macOS-specific shortcut labels and Finder wording.
- Screen reader behaviour (accessible names checked through the DOM and aria snapshots only): 0 unnamed controls, 0 controls under 24 px.

## Passed
One top bar, one Help/Settings/Panels/chip with 7 videos; one tip card; keys stay in the card; Enter and Space on other controls keep their own job; midnight rollover; every Shortcut-list key pressed and working; Help trap and focus return; synonyms for cookies, sign in, 1080p, undo, look; report queue de-duplicated and emoji-safe; panel moves by drag and menu; saved mouse resize; Symbols Close and Esc; no text under 12px, no contrast failures, nothing outside the token set across 25 states; scrollers reachable by keyboard.
