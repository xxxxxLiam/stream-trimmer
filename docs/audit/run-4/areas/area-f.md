# Area F (run 4): Help, tips, report a problem, top bar and update pill, layout, window chrome, keyboard, zoom (rebuild/canvas @ f5365db)

## Scope covered
Help drawer (search incl. hostile input, answers, shortcuts, Report a problem incl. Sent/Saved pages, interrupted report, reopen), tips (Turn off, other video), top bar and update pill (downloading, error mid-download, ready), panels and layout (move, resize, corrupt/oversized/old-shape layout, tiny windows), window chrome (drag strip, faked mac and Windows), keyboard reach (70-stop Tab sweep, focus return), drawer stacking and Esc order, zoom (View menu cap), midnight rollover, Symbols window, a 30-cycle "day" session. Not covered in run 4: see Unverified.

## How I ran it
Worktree /home/user/audit-wt/area4-F at f5365db, stub4-F (yt-dlp stub, real ffmpeg), Workspace fixture, 1440x900 under xvfb, one app at a time, each launch in its own process. Run 3 scripts copied to run-4/scripts/F/ and re-run (run 3 `lib.cjs`/`vlib.cjs` with paths changed); new scripts are `f4-*.cjs`. Relay is unreachable, so `report:send` is replaced in the main process; `updater:status` events are injected. Not verified against real YouTube. Harness note: a second launch inside one node process still fails ("addInitScript: Target ... closed"); this cut `v4-zoom-matrix`, `v5-layout-big-to-small` and the second half of `n2-tips`/`s1-symbols` (their coverage is substituted by p2, f3-menu-zoom, f3-tips-order, and the run 3 pass).

## Run 3 findings
| ID | Verdict | One-line proof |
|---|---|---|
| F3-1 Ctrl+Enter in drawer field makes a clip | **fixed** | Ctrl+Enter in #report-note and #help-q: clips 2,0 before and after (proof/F/f3-keys-iso2note.txt, f3-keys-iso.txt); with no drawer Ctrl+Enter still clips (k1-shortcuts.txt, f4-longsession.txt) |
| F3-2 focus to BODY after Send | **fixed** | active after Send is the "Sent. Thank you." status DIV; Tab 1 lands on Back to Help (proof/F/f3-report-sent.txt) |
| F3-3 closing Help mid-send loses result | **fixed** | Esc while sending, reopen: lands on "Sent. Thank you.", sends: 1 (proof/F/f3-report-interrupt.txt). Once seen, next reopen is the normal top page (f4-storiesreport.txt) |
| F3-4 pill vanishes on checking/error, NaN | **partly fixed** | checking/error/NaN no longer hide it or print NaN (f3-pill.txt); but it now never leaves after a failed download, see F4-1 |
| F3-5 Help search misses text size | **partly fixed** | "zoom in", "text bigger", "large text", "font size" now find an answer, but it is the timeline zoom answer, which says nothing about window text size, see F4-3 (proof/F/f3-zoomhelp.txt) |
| F3-6 Shortcuts omits Ctrl B | **fixed** | helpContent.ts SHORTCUTS has "⌘ B Save the marked part for later"; Ctrl+B handler still answers (k1-shortcuts.txt) |
| F3-7 Row opacity dims text | **fixed** | Row.tsx:18 `dimmed: "border-transparent text-disabled"`; no `opacity-70` left in renderer |

## Streak re-checks (items at streak 2, third report)
| ID | Streak before | Verdict | Proof |
|---|---|---|---|
| F2-1 Turn off tips for every video | 2 | fixed | v3b-tips-off-other-video.txt: `[]` on another video, saved on=false |
| F2-2 Ctrl B handler | 2 | fixed | k1-shortcuts.txt |
| F2-3 report counter/limit/empty | 2 | fixed | f4-storiesreport.txt: whitespace-only Send disabled, 3000 chars kept 2000, "2000 / 2000"; n1 timeout is the disabled button |
| F2-4 search gaps | 2 | fixed | f3-zoomhelp.txt (transcript, speed, quota, slow, layout, panels, fit, scroll, undo) |
| F2-5 Esc from Help lands on Help button | 2 | still accepted polish, unchanged | f3-report-sent.txt "Esc closes drawer ... active: ui-help-button" |
| F2-6 oversized timeline crushes Preview | 2 | fixed | p2-layout-corrupt-sizes.txt: preview 388x232 at 900x600 and 1024x640, 2560x1440 fine (v5 launch failed, harness) |
| F2-7 View > Zoom In passes cap | 2 | fixed | f3-menu-zoom.txt: stops at css 735 |
| F2-8 opacity on text | 2 | fixed | grep: no `opacity-70` in src/renderer |
| F-1 one Help/Settings/Panels | 2 | fixed | n2-tips.txt counts help 1, settings 1, panels 1, chip 1 with 7 videos; f4-longsession helpBtn 1 throughout |
| F-2 Enter/Right in field leave tip | 2 | fixed | n2-tips.txt first launch (tip stays 1 of 1) |
| F-4 focus back to opener | 2 | fixed | k3-focus-return.txt (Settings, Panels, Campaign chip). Clip menu returns to "Where clips go" which is that menu's own trigger |
| F-7/F-8 panels drag, menu, resize | 2 | fixed | p1-panels.txt (35 draggable, Reset, keys 220..560, drag +200 saved 498) |
| F-9 report dedupe | 2 | fixed | f3-report-sent.txt sends: 1 after double click, emoji intact (f4-storiesreport.txt payload) |
| F-11 Symbols window single, Close works | 2 | not completed | s1-symbols.txt copies a phrase and has named tabs/Close; script died on a harness error (second launch) before the Close step |
| F-12 Tabs stay in drawer | 2 | fixed | v1-help-buttons.txt: Help stops only 32 and 82 (the drawer and the page), no escape; Help trap holds |
| F-14 contrast | 2 | not completed | n7 timed out partway; found one new item, see Lead 1 |
| F-3, F-15 | 2 | not re-run | not identified individually in the run 3 report |
| F3-era minors F-5, F-10, F-13, F-16 (streak 1) | 1 | fixed | f3-zoomhelp, p2, f3-menu-zoom, f3-pill. Counted again toward run 5 |

## User stories
1. **Morning, tips on, 7-video workspace.** One tip card, "Got it" clears, Enter/Right in a field leave the tip alone. PASS (n2).
2. **Turn off tips, next video.** No tips. PASS (v3b).
3. **Types hostile text into Help search**: `(`, `[`, `\`, `.*`, `<script>`, emoji, Arabic, dotless i, 600 chars, `%`, `$&`, upper case. No error, no injected node, sensible lists ("No answer for that yet" plus Report a problem when nothing matches). PASS.
4. **Reports a freeze with emoji, Arabic, HTML and quotes in the note.** Whitespace-only blocked, 3000 chars cut to 2000, Esc and reopen keeps the unsent note, Send once, payload intact, Sent page, next reopen is normal. PASS.
5. **Relay down, first report, then a second report.** "Saved. Clipr will send it when it can.", Back to Help, second report empty, goes (2 sends). PASS.
6. **Closes Help while the report sends.** Reopen shows Sent once, sent exactly once. PASS (F3-3 fixed).
7. **Ctrl+Enter in the Report note / Help search.** Nothing clips. PASS (F3-1 fixed).
8. **Opens Help, Settings and Symbols with the keyboard, then presses Esc.** Drawers stack; the first Esc closes the one underneath, not the one in front. FAIL, F4-2.
9. **Update downloads, then loses the connection.** Pill keeps saying "Downloading update 60%" after the error. FAIL, F4-1.
10. **Asks Help for bigger text.** Gets the timeline zoom answer. Partly, F4-3.
11. **Old-shape settings: layout `{not json`, tips.seen "yes", tips.on "maybe", layoutVersion 99.** App boots to the workspace, Help and Panels menu work, no crash (the corrupt string is left in storage, not rewritten until a layout change). PASS.
12. **Window shrunk to 720x480, 640x400, 480x320.** No page scroll (scrollWidth equals window), Help button reachable, Help drawer fits (height shrinks). PASS.
13. **Keyboard only: 70 Tab presses across the main window.** 0 unnamed stops, 0 focus on body, 51 distinct stops, 2px outline on every stop. PASS.
14. **A clipper's day: 30 cycles of Help search, Settings, Panels menu, with 3 Ctrl+Enter clips.** DOM 1746 to 1740 nodes, heap 17 to 13 MB, 0 dialogs/menus left, 1 Help button. 3rd Ctrl+Enter respects the day's quota (3 of 3). PASS.
15. **Midnight with 2 clips today.** Timer rolls "2 of 3 today" to "0 of 3 today" at 00:00:07. PASS (n5; the script's own screenshot call broke, not the app).
16. **Start screen on a mac/Windows title-bar build (faked).** 44 px strip, nothing under it. PASS (real drag unverified).

## Findings

### F4-1  Update pill keeps saying "Downloading update N%" forever after a failed download
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Launch Workspace fixture. 2. Main sends `updater:status` `{state:"downloading", percent:60}`: pill "Downloading update 60%". 3. Main sends `{state:"error", message:"net::ERR_INTERNET_DISCONNECTED", url}` (what updateController.ts:129 and updatesService.ts:28/41 send). 4. Wait.
- **Expected**: a download that failed stops claiming progress (pill gone, or an error pill with the releases link); the clipper must not believe an update is on its way. (F3-4 only asked that "checking" not hide a live download.)
- **Actual**: the pill stays at 60% indefinitely; only "ready", "none", "manual" or "available" clear it. The same effect for a stalled download.
- **Proof**: proof/F/f4-storiespill.txt (still "Downloading update 60%" 3 s after error); scripts/F/f4-stories.cjs pill; also f3-pill.txt "error mid-download".
- **Suspected file**: src/renderer/src/features/updates/hooks/useUpdateStatusEffects.ts (the F3-4 branch: `else if (s.state === "ready" || "none" || "manual" || "available")` omits "error" after the download has stalled).

### F4-2  Esc closes the Help drawer hidden under Settings, so the visible drawer stays and nothing seems to happen
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Ctrl+/ (Help). 2. Ctrl+, (Settings). Both open at the same rect (999,53,440x786), Settings on top. 3. Press Esc once.
- **Expected**: Esc closes what is in front (last opened); a mouse click on the Help button replaces Settings with Help, so the drawers behave as one slot.
- **Actual**: the first Esc closes Help (underneath, invisible); Settings stays; focus lands on the Help button. A keyboard-only clipper sees no change and presses Esc again. Ctrl+; (Symbols) over both behaves the same (Esc1 leaves Help+Settings, focus BODY). Mouse and key routes disagree (clicking the Help button while Settings is open swaps drawers). Panels menu stays open when Ctrl+/ opens Help.
- **Proof**: proof/F/f4-esc-order.txt, f4-esc-order-both-open.png, f4-esc-order-after-esc1.png, f4-storiesstack.txt; scripts/F/f4-esc-order.cjs
- **Suspected file**: src/renderer/src/features/help/hooks/useHelpController.ts (own Esc handler on the Help drawer, no check that it is the front one); routes/App.tsx (Ctrl+, does not close Help)

### F4-3  "text bigger / large text / font size" lands on the timeline zoom answer, which never mentions window text size
- **Severity**: polish
- **Status**: confirmed
- **Steps**: Help, type "text bigger" (also "large text", "font size", "magnify").
- **Expected**: icp.md accessibility: a person needing larger text finds that Ctrl/Cmd + and Ctrl/Cmd - (View menu) resize the app, and the 720 px cap.
- **Actual**: the only hit is "How do I zoom the timeline?" ("Use − and + ... Press Fit"). F3-5's fix added synonyms, not an answer.
- **Proof**: proof/F/f3-zoomhelp.txt
- **Suspected file**: src/renderer/src/features/help/utils/helpContent.ts:255-260 (timeline-zoom answer carries the text-size synonyms)

## Leads for other areas (seen while auditing, not mine)
1. **Timeline lane (area B):** the contrast sweep (n7, ExportUndo fixture) flags a 12px lane button `BUTTON.absolute top-[5px] h-[24px] overflow-hidden text-e...` with text "Story Never" whose computed colour is `rgba(0,0,0,0)` (contrast 1.00). Run 3's sweep of the same fixture did not list it; file changed since: `ClipsLane.tsx` (stacked bars, commit 40263a8). May be an intentional name layer, but it would be invisible text if it is the visible label. Proof: proof/F/n7-contrast.txt.
2. **Videos panel (area D/B):** "Done with this video" button is 36x36 in the Tab sweep (CLAUDE.md target 44). Proof: proof/F/f4-storiestabsweep.txt. Other short stops are resize handles and the Position bar (not controls to click).

## Unverified (needs real network/Mac/Windows)
- Real relay delivery (relay faked at the IPC handler); real "Sent" path.
- Whether the 44 px strip drags a mac/Windows window and survives full screen; crash screen strip (not forced); Windows overlay buttons.
- Ctrl/Cmd + and wheel zoom against the cap (no OS-level key injector); menu route proven.
- Screen reader speech (only the AX tree: 0 unnamed controls).
- Real download progress and real restart-to-update (events injected).
- Not completed in run 4: v4 zoom matrix and v5 big-to-small layout (harness second-launch failure), Symbols Close step, F-14 full contrast sweep (timeout). These keep their previous streak, not extended.

## Passed
Ctrl+Enter quiet in drawer fields; Report a problem (cap 2000, whitespace blocked, unsent note kept across Esc, Sent and Saved pages, focus to the result, interrupted report visible on reopen once, double click sends once, relay down then retry, unicode/RTL/HTML payload intact); Help search robust to hostile input; Ctrl B listed and works; shortcuts Ctrl+, Ctrl+/ Ctrl+; Esc; focus returns to openers; Help Tab trap; 70-stop Tab sweep with no unnamed stop; panels drag/menu/keyboard resize/Reset and corrupt, old-shape and oversized layouts boot with Preview and Timeline; 480x320 window has no page overflow and a fitting drawer; View > Zoom In capped at 735 css px; midnight rollover; 30-cycle session without leaks; drag strip placement.
