# Area F (run 3): Help, tips, layout, update pill, window chrome, keyboard and zoom (rebuild/canvas @ aaa7abc)

## Scope covered
Help drawer (search, answers, shortcuts, Report a problem incl. the new Sent page #138), tips (order, keys, Turn off, replay), top bar and update pill (downloading state #152), panels and layout (move, resize, corrupt and oversized layouts, small windows), window chrome (drag strip on start and crash screens #157, faked mac and Windows chrome), keyboard reach and focus, accessible names, zoom (View menu cap, zoom matrix, Help zoom answer #153), midnight rollover, Symbols window. Not covered in run 3: Windows-chrome strip run separately (same code path as mac, only the mac fake was run); crash screen strip not rendered (read only); full-screen behaviour of the strip.

## How I ran it
Worktree /home/user/audit-wt/area3-F at aaa7abc, stub3-F (yt-dlp stub, real ffmpeg), Workspace fixture, 1440x900 under xvfb, one app at a time. Run 2 scripts copied to run-3/scripts/F/ (paths changed to stub3-F) and re-run; new scripts are the f3-*.cjs files. Relay is not reachable, so `report:send` was replaced in the main process for the Sent-page tests; `window:chrome` was replaced to fake mac/Windows chrome. Harness note: in this container a second `launch` inside one node process usually dies with "addInitScript: Target page, context or browser has been closed" (also in run 2 scripts n2/n6b/v3b second half); first launch per process works, so each story that needs a launch is its own process. Not verified against real YouTube.

## Run 2 findings
| ID | Verdict | One-line proof |
|---|---|---|
| F2-1 Turn off tips only for one video | **fixed** | v3b: after mouse Turn off tips, other video "Founder story, part 2" shows `[]`, saved on=false (proof/F/v3b-tips-off-other-video.txt) |
| F2-2 Export hint says Ctrl B, no handler | **fixed** | Handler exists (App.tsx:493); k1 Ctrl+B answers "Already saved as Honest Version" for the marked range (proof/F/k1-shortcuts.txt) |
| F2-3 report counter/limit, empty report | **fixed** | counter "0 / 2000", maxlength 2000, Send disabled on empty note (proof/F/n1-report.txt; script timeout is the disabled button, which is the fix) |
| F2-4 search gaps | **fixed** (see F3-5 for phrases) | transcript, speed, quota, slow, layout, panels, fit, scroll all return an answer; Undo says 8 seconds (proof/F/f3-zoomhelp.txt, h1-help-search.txt) |
| F2-5 Esc from Help lands on Help button | **still as run 2 (polish, accepted)** | focus after Esc: ui-help-button (proof/F/h1-help-search.txt, f3-keys...); no loss |
| F2-6 oversized timeline crushes Preview | **fixed** | 900x600 saved huge sizes: preview 388x232; 1024x640 388x232; 1160x760 388x232 (proof/F/p2-layout-corrupt-sizes.txt, v5-layout-big-to-small.txt) |
| F2-7 View > Zoom In passes the cap | **fixed** | 8 menu Zoom In presses at 1160x760 stop at css width 735, preview 388 wide (proof/F/f3-menu-zoom.txt) |
| F2-8 opacity on text (Ctrl V chip, pill) | **fixed** | no `opacity-70` left; pill uses fg-dim (see F3-4 for the pill's other points) |

## Run 1 leftovers
| ID | Verdict | Proof |
|---|---|---|
| F-5 search misses (partly) | **fixed** | f3-zoomhelp.txt: every word run 2 listed now answers |
| F-6 shortcuts vs handlers (partly) | **partly fixed** | list now has Shift N, R, Ctrl R, L, F, 1-9, Tab, comma, semicolon, slash; still no Ctrl B (works) see F3-6 |
| F-10 corrupt layout hides Preview/Timeline (partly) | **fixed** | p2 and v5: all shapes boot with Preview and Timeline, heights clamp |
| F-13 zoom crushes preview (partly) | **fixed** (menu route proven; key chord needs OS-level keys, unverified) | f3-menu-zoom.txt |
| F-16 update pill downloading draws nothing | **fixed** | "Downloading update 40%" span, role=status (f3-pill.txt); small edges in F3-4 |
| F-1,2,3,4,7,8,9,11,12,14,15 (fixed in run 2) | **not re-run except cheap ones; re-confirmed** | F-1 one Help/Settings/Panels with 7 videos (n2 counts); F-2 Enter/Right in field leave tip (n2); F-4 focus back to opener (k3); F-7/F-8 panels p1 (drag, menu, keyboard resize 220..560, saved 498); F-9 report dedupe (n1: 1 queued after double click, emoji intact); F-11 Symbols window single, Close works (s1); F-12 40 Tabs stay in drawer (v1 stops 32/82 only Help); F-14 contrast 0 failures across 25 states (n7) |

## User stories
1. **First-hour returning clipper, tips on, Workspace with 7 videos.** One tip card, "Got it" clears it, marking tour starts once the export bar shows a range. PASS. (The "Press O" click route `#ui-mark-out` cannot be clicked in this layout, the span only exists with no section chips: unverified, key routes pass.)
2. **Turns tips off, opens another video.** No tips. PASS (F2-1 fixed).
3. **Types a question in Help: cookies, quota, layout, speed, transcript, panels.** All answer. "zoom in", "text bigger", "large text" do not. PASS with F3-5.
4. **Reports a freeze, relay up (faked).** Types note, presses Send (slow 1.5 s), double click sends once, page turns to "Sent. Thank you.", Copy details says Copied, Back to Help returns, second report starts empty with Send disabled, Esc closes and focus goes to Help button. PASS; F3-2 (focus).
5. **Reports with the relay down.** "Saved. Clipr will send it when it can." and Copy details only. PASS.
6. **Closes Help while the report is still sending.** Sent once, but the clipper never sees the result and the note is gone. F3-3.
7. **Types Ctrl+Enter to send the report note.** A clip is made behind the drawer and the day's count goes up. FAIL, F3-1.
8. **Update downloads while working.** Pill shows 0..100 %, restart pill replaces it, bar stays inside 1160 px. Manual check mid-download hides the pill. PASS with F3-4.
9. **Start screen on a Mac/Windows title-bar build (chrome faked).** Drag strip 44 px high across the top, no control sits under it. PASS (real dragging unverified).
10. **Window at the minimum, zoom steps from the View menu.** Stops at 735 css px, preview 388 wide. PASS. At 1160 px wide 200 % text is unreachable (cap), a person needing it must widen the window (known, noted in run 2).
11. **Panels: drag, close all, Reset, keyboard resize, mouse resize, huge saved sizes at 900x600, 1024x640, 2560x1440.** PASS.
12. **Open past midnight with 2 clips today.** Chip goes to "0 of 3 today" on the timer with no click. PASS (n5).
13. **Keyboard only: Settings, Panels menu, Clip menu, Campaign chip, Esc each return focus to their opener; Tab inside Help never leaves the drawer.** PASS.
14. **Symbols window opened twice.** One window, copy works, Close works. PASS.

## Findings

### F3-1  Ctrl+Enter typed in the Report note (or Help search) makes a clip behind the drawer
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Launch Workspace fixture (Honest Version range marked, "2 of 3 today"). 2. Ctrl+/ for Help, open Report a problem, type "it froze". 3. Press Ctrl+Enter (a habit for "send") with the note focused. 4. Same in the Help search box.
- **Expected**: keys typed in a drawer field stay in the field; run 3 brief lists "keys under dialogs" as fixed in v18; the clip shortcut should not fire while a drawer text field has focus.
- **Actual**: a real clip starts ("Clip saved Honest Version ES 5.mp4", Undo ring 8 s), the day's count goes 2 to 3 ("Done for today"), `usedRanges` 2 to 3. Other keys (Ctrl+B, Ctrl+Z, Ctrl+R, R, Delete, Space, I, O, F, H, Z) are correctly ignored. A mistaken clip is undoable inside 8 s, but the clipper is not looking at the main window.
- **Proof**: proof/F/f3-keys-iso.txt, f3-keys-iso2-note.txt, f3-keys-under-help.txt; scripts/F/f3-keys-iso.cjs, f3-keys-iso2.cjs note
- **Suspected file**: src/renderer/src/features/workspace/utils/workspaceShortcuts.ts (Mod+Enter not guarded by the typing/drawer check the other keys use), routes/App.tsx

### F3-2  Focus falls to the page body when Send report is pressed and stays there on the Sent page
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Help, Report a problem, type a note. 2. Tab to Send report, press Enter (relay slow). 3. Read where focus is.
- **Expected**: focus stays in the drawer on something useful (the status or Back to Help), CLAUDE.md keyboard route.
- **Actual**: the button becomes disabled while sending, focus becomes BODY and remains BODY after "Sent. Thank you." / "Saved." (first Tab then lands on Back to Help). The drawer trap holds, nothing lost.
- **Proof**: proof/F/f3-report-sent.txt, f3-report-fail.txt (active: BODY)
- **Suspected file**: src/renderer/src/features/help/components/HelpReport.tsx:disabled button, useReportMutations.ts

### F3-3  Closing Help while a report is sending hides the result and clears the note
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Send a report (relay slow 2.5 s). 2. Esc at once. 3. Wait, reopen Help, Report a problem.
- **Expected**: the clipper learns it went (or was kept).
- **Actual**: it is sent exactly once, but reopening shows an empty form with no "Sent"; the person may send it again.
- **Proof**: proof/F/f3-report-interrupt.txt
- **Suspected file**: src/renderer/src/features/help/hooks/useReportMutations.ts (state lives in the drawer)

### F3-4  Update pill: vanishes on a "checking" or "error" status mid-download, "NaN%" if percent is missing, width jitter
- **Severity**: polish
- **Status**: confirmed (checks by injected status events; main always sends a number, so NaN is unreachable today)
- **Steps**: 1. Send `updater:status` downloading 50. 2. Send `{state:"checking"}` (manual Check for updates during a download). 3. Send downloading 80, then `{state:"error"}`.
- **Expected**: pill keeps showing while the download runs.
- **Actual**: pill disappears on checking and on error while the download may continue; `percent: undefined` shows "Downloading update NaN%"; the pill width changes 181 to 195 px as digits grow and shifts the title area. `role=status` announces every integer.
- **Proof**: proof/F/f3-pill.txt
- **Suspected file**: src/renderer/src/features/updates/hooks/useUpdateStatusEffects.ts:24-26, components UpdatePill.tsx:14-18

### F3-5  Help search: multi-word phrases and app text size have no answer
- **Severity**: polish
- **Status**: confirmed
- **Steps**: Help, type "zoom in", "text bigger", "large text", "font size".
- **Expected**: icp.md/accessibility: a clipper who needs bigger text finds the Ctrl +/- answer; "zoom in" finds the timeline answer.
- **Actual**: "zoom in" lists the Final Cut look answer and Shortcuts but not "How do I zoom the timeline?"; "text bigger", "large text", "font size" only offer Report a problem. No answer covers window zoom or its 720 px cap.
- **Proof**: proof/F/f3-zoomhelp.txt
- **Suspected file**: src/renderer/src/features/help/utils/helpContent.ts:255-261, helpSearch.ts

### F3-6  Shortcuts list omits Ctrl B (Add a moment), which works and is named in Export's empty state
- **Severity**: polish
- **Status**: confirmed
- **Steps**: Help > Keyboard shortcuts; read; compare with Export's "press Ctrl B".
- **Expected**: Help lists the key Clipr itself tells people to press.
- **Actual**: not listed (A B D line is the Scissors tool key).
- **Proof**: proof/F/k1-shortcuts.txt (Ctrl+B handler answers), helpContent.ts:276-295
- **Suspected file**: src/renderer/src/features/help/utils/helpContent.ts:276

### F3-7  Whole-row opacity still dims row text (CLAUDE.md: no opacity-dimmed text)
- **Severity**: polish
- **Status**: likely (code reading; contrast audit n7 passes 0 failures)
- **Steps**: view a made/dimmed export row.
- **Expected**: dimmed text uses a token, not opacity.
- **Actual**: `dimmed: "border-transparent opacity-55"`.
- **Proof**: none beyond n7 (passes contrast)
- **Suspected file**: src/renderer/src/shared/components/Row.tsx:18

## Unverified (needs real network/Mac/Windows)
- Real relay delivery and the real "Sent" path (relay unreachable; faked at the IPC handler).
- Whether the 44 px drag strip actually drags a macOS/Windows window and survives full screen; only DOM (strip present, nothing under it) was checked with faked chrome. Windows overlay buttons not seen.
- Crash screen strip (CrashScreen.tsx renders it; crash not forced).
- Ctrl/Cmd + and wheel zoom against the cap (no OS-level key injector).
- Screen reader behaviour (AX tree: 0 unnamed controls only).
- Mac shortcut labels. About shows "Clipr 17.0.0" from package.json in this build, while v18.0.0 is released: assumed stamped at release build, not checked.

## Passed
One top bar/Help/Settings/Panels/chip with 7 videos; tips never steal keys, Turn off holds across videos; Help search covers transcript, speed, quota, layout, panels, fit, cookies, 1080p, undo; Report a problem: counter, 2000 cap, empty disabled, double click sends once, Sent and Saved pages, Copy details, Back to Help; panels drag, menu, keyboard and mouse resize persist; oversized layouts never crush Preview at 900x600, 1024x640, 2560x1440; View > Zoom In capped; Help and Settings drawers reach their last row by keyboard at 150 % and 200 %; focus returns to openers; Help trap holds; midnight rollover; Symbols window; contrast 0 failures across 25 fixtures; update restart and download pills; start-screen drag strip placed with nothing beneath it.
