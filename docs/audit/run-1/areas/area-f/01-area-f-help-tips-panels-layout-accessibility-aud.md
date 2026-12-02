# Area F: Help, tips, panels layout, accessibility (audit run 1, branch rebuild/canvas @ 49c9a21)

## Scope covered
Help drawer (search and synonyms, every answer, Shortcuts, Report a problem, About), first-use tips, update pill, Symbols window, panels (move, reorder, close, Panels menu ticks, resize, Reset/Save layout, corrupt saved layout, closing all, window sizes, zoom), keyboard route and focus return, accessible names, keyboard reach of scrollable regions, focus ring, contrast/size/token audit.

## How I ran it
Worktree /home/user/audit-wt/area-F, stub root /tmp/claude-0/audit/stub-F (fake yt-dlp, real ffmpeg), `fakeYT.js` player, Workspace fixture, one app at a time under xvfb. Shared helper `scripts/F/lib.cjs`; every finding cites a script in `/mnt/project-files/audit/run-1/scripts/F/` and output in `proof/F/`. Playwright aria snapshot used as the accessibility tree. Contrast computed from getComputedStyle (`audit-fn.cjs`), compositing alpha and ancestor backgrounds. Note: the app enforces a minimum window of 1160x760 (windows.ts:61), so 900x600 and 1024x640 are only reachable by zoom/large text; I ran them anyway by forcing the size. Note on tokens: the app uses the Clean Cut palette (Ice #5FD8CA, bg #0A0D0F, fg #F2F5F6, fg-dim #94A0A5, disabled #8B979C); the CLAUDE.md table (bg #0B0B0C, accent #FF6363 ...) is stale, which decisions-current.md acknowledges ("Brand"). I checked against the shipped tokens and flagged anything outside them or below 4.5:1.

## User stories
1. **Clipper forgets a key, opens Help with Ctrl+/ and searches "look", "template", "LUT".** All three find the Final Cut look answer. PASS.
2. **Searches "cookies", "sign in", "1080p", "login".** No answer; "No answer for that yet" + Report a problem. The sign-in help page exists but search never finds it. FAIL (F-5).
3. **Reads each of the five answers, Back, Esc.** All open with the right text; Esc closes; but focus drops to the page body each time (F-4). PARTIAL.
4. **Presses every key listed in Shortcuts.** Space, J, K, L, I, O, M, N, Ctrl+Enter, Ctrl+L, Ctrl+, Ctrl+/ and Esc work; Ctrl+B does nothing; Shift+N, Ctrl+; and Ctrl+R work but are not listed. FAIL (F-6).
5. **Reports a problem with an empty note, a 5,000-character note, emoji and Arabic text; relay down.** Always "Saved. Clipr will send it when it can." and kept in settings.json; Copy details includes the note. Double press makes two copies, the cut can split an emoji, the old note stays in the box. FAIL (F-9). Relay itself UNVERIFIED (REPORT_RELAY_URL is "" in this build).
6. **First launch with an empty settings.json.** No tip. PASS. Returning user, video open, tips on: tip appears 1 to 2 s after the video loads, 3 steps then the export tip. PASS for "never on first launch" and "max 3 steps".
7. **Follows a tip with the keyboard (Tab to "Turn off tips", Enter; press I when told to).** Enter advances the tip instead; "Press I" does not complete the step; no Skip step. FAIL (F-2, F-3).
8. **Quits mid-tips and relaunches.** Seen list and on/off survive; Replay in Help restarts the open panel's tips (visible once Help is closed). PASS.
9. **Update ready arrives (restart mode, then download mode).** Pill shows "Restart to update" / "Get version 14.1.0", click with nothing staged leaves it up, clears on null. Only the ready state exists (no checking/downloading state). PASS with note (F-12 duplicate DOM).
10. **Opens Symbols from the main process (twice), copies a symbol and a phrase.** One window, clipboard correct, "Copied" shows, search and no-match work. Close by Esc could not be proven under Playwright; the window has no close button (F-11). PARTIAL.
11. **Rearranges panels: reorder, close with Delete, Panels ticks, Reset, close everything, resize by keyboard.** All work; moving a tab to another group is not possible (F-7); mouse drag-resize is not saved (F-8).
12. **Boots with 10 kinds of corrupt or odd saved layout.** None crash. Partial layout can drop Preview and Timeline (F-10); oversized saved sizes crush the preview to 0 (F-10).
13. **Large text, zoom 150% and 200% at the minimum window.** Footer controls and drawers stay reachable, drawers scroll by keyboard; Preview shrinks to 141 px then 0 px wide (F-13).
14. **Keyboard-only through the loop: Tab, Ctrl+Enter, Settings/Help/menus and Esc.** Works, but Tab order puts Help last, six hidden duplicate Help stops exist, and Enter is swallowed while a tip shows (F-1, F-2).

## Findings

### F-1  Seven "Help" buttons in the tab order: one visible, six zero-size, and the real one is last
- **Severity**: major
- **Status**: confirmed
- **Steps**: 1. Launch with the Workspace fixture (several open videos). 2. Run `scripts/F/a1-dup-help-buttons.cjs`. 3. Press Tab repeatedly from the top of the page.
- **Expected**: One Help control, reached in visual order (after Panels); unique ids; a screen reader finds one "Help".
- **Actual**: `#ui-help-button` exists 7 times (one per open video's workspace, each portalled to body). Six are 2x2 px at (0,0) yet focusable (tabIndex 0, visible), so Tab stops on them with no visible focus; a screen reader lists seven "Help" buttons. The visible one is the last DOM node, so a keyboard user reaches it only after ~26 stops through the whole app (stop 26 to 32 are all "Help"), and after Help comes the campaign chip, so the order is also out of step with the screen. Same duplication affects `#ui-settings`, `#ui-update-pill`, `#ui-campaign-chip` (hidden ones are display:none, so only Help leaks). Playwright `click('#ui-help-button')` also fails because the first match is a ghost, which is how the shipped harness fixtures time out.
- **Proof**: scripts/F/a1-dup-help-buttons.cjs (output: count 7, rects `[0,0,2,...]`); proof/F/ (tab sequence in the script output)
- **Suspected file**: src/renderer/src/features/help/components/HelpButton.tsx:53-106 (portal per instance, no inert/hidden for inactive tabs)

### F-2  While a tip is showing, Enter and the arrow keys are taken by the tip everywhere
- **Severity**: major
- **Status**: confirmed
- **Steps**: 1. Seed `clipper.tips.on: true`, open a video. 2. When "1 of 3" shows, focus "Turn off tips" and press Enter. 3. Focus the Panels button (or the link field with text) and press Enter. 4. Press ArrowLeft in a text field.
- **Expected**: first-use-tips-plan.md: Enter/arrows move between steps inside the card; "Turn off tips" works; the rest of the app keeps working.
- **Actual**: A window-level keydown preventDefaults every Enter. Enter on the focused "Turn off tips" advances to step 2 and tips stay on (a keyboard user cannot turn tips off). Enter on the Panels button does not open it. Enter in the video link field is swallowed by the tip, which advances. Arrow keys in a field move the tip. Also Ctrl+Enter (Clip) advances the tip. The card also does not reliably take focus (focus stayed on the previous control in one run) and sits last in the DOM.
- **Proof**: scripts/F/t3-tip-enter-swallow.cjs, scripts/F/t2-tips-keys.cjs
- **Suspected file**: src/renderer/src/features/tips/components/TipCard.tsx:35-45

### F-3  Tips are not "completed by the real action" and there is no "Skip step"; copy uses "Cut"
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Tips on, video open. 2. At "Press I where the clip should start" press I. 3. Look at the buttons.
- **Expected**: decisions-current.md: "completed by the real action, 'Turn off tips' and 'Skip step'"; first-use-tips-plan.md "Press I to mark the start" waits for I.
- **Actual**: Pressing I does nothing to the tip (stays "1 of 3"); only Next/Enter advances. Buttons are "Turn off tips" and "Next"/"Got it", no Skip step. Step 3 says "Cut saves the clip as its own file" and the export tip says "Cut one whenever you are ready", but the button is labelled Clip everywhere (decisions-current: label always says Clip); the registry target `#ui-cut` is a different element from the Clip button. Esc on a tip marks it seen and the next tip appears at once. No test covers the labels in tips (Help has one, tips none).
- **Proof**: scripts/F/t2-tips-keys.cjs, scripts/F/t1-tips.cjs
- **Suspected file**: src/renderer/src/features/tips/utils/tipRegistry.ts:17-29; TipCard.tsx

### F-4  Focus is lost when Help closes or changes view
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Focus Settings (or any control), press Ctrl+/ then Esc. 2. Repeat opening Help with the mouse. 3. In Help, ArrowDown to a question and press Enter.
- **Expected**: Brief and tips plan: focus returns to where it was; useHelpController's own header comment promises "hands focus back to the Help button on close".
- **Actual**: After Esc focus is `BODY` (keyboard user starts again from the top, ~27 Tabs from Help, see F-1). Opening an answer or going Back also drops focus to BODY because the focused row unmounts. Settings, Panels menu, Clip menu and Campaign menu all return focus correctly, so Help is the odd one.
- **Proof**: scripts/F/h2-help-views.cjs, scripts/F/k3-focus-return.cjs
- **Suspected file**: src/renderer/src/features/help/hooks/useHelpController.ts:32-41 (no focus restore), HelpDrawer.tsx

### F-5  Help search cannot find sign-in/cookies/1080p, Undo, speed, transcript, or key names
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Open Help. 2. Type "cookies", "sign in", "1080p", "login", "undo", "transcript", "esc", "space".
- **Expected**: help-content-plan.md: search covers the questions, answers, More items and keyboard shortcut names; the brief asks for "cookies" and "sign in".
- **Actual**: All return "No answer for that yet". The "Sign in for 1080p" page exists (opened by the footer pill) but has no search entry. The shortcuts search indexes only the descriptions, not the key names, so "esc"/"enter"/"space" miss. Punctuation-only or emoji queries ("🎬", "(") match everything (no filtering), harmless. A 5,000-character query is fine.
- **Proof**: scripts/F/h1-help-search.cjs
- **Suspected file**: src/renderer/src/features/help/utils/helpSearch.ts:27-37; helpContent.ts (no sign-in answer or More row)

### F-6  Shortcuts list promises Ctrl/Cmd+B, which does nothing; real shortcuts are missing from it
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Open a video, press Ctrl+B (listed "Save the part for later"). 2. Compare with Help > Keyboard shortcuts.
- **Expected**: Shortcuts list matches the keys the app handles (the brief; decisions-current.md).
- **Actual**: Ctrl+B has no handler (no visible change, bank unchanged). Not listed though working: Shift+N (next video), Ctrl+; (Symbols), Ctrl+R (show last clip in folder), Ctrl+T/W/Shift+T and Ctrl+1-9/Tab (video tab shortcuts). Ctrl+W closes the open video with no confirmation (Ctrl+Shift+T reopens it) and is documented nowhere. Everything else listed (Space, J K L, I, O, M, N, Ctrl+Enter, Ctrl+L, Ctrl+, Ctrl+/, Esc) was pressed and works; R only when a clip failed (not exercised).
- **Proof**: scripts/F/k1-shortcuts.cjs, scripts/F/k2-flags.cjs
- **Suspected file**: src/renderer/src/features/help/utils/helpContent.ts:92-106 (SHORTCUTS); WorkspaceContext.tsx:290-326

### F-7  A panel cannot be moved to another group
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Drag the Export tab onto the left tab strip. 2. Open the right group menu. 3. Try Alt+Arrow on a tab.
- **Expected**: decisions-current.md: "panels can be moved, grouped, resized and closed" (Premiere-style tab strips).
- **Actual**: No tab is draggable (0 draggable elements); the group menu offers only Close, Reset layout and Save layout; Alt+Left/Right only reorders within the same group. Tabs can never change group.
- **Proof**: scripts/F/p1-panels.cjs
- **Suspected file**: src/renderer/src/modules/layout/components/PanelTabStrip.tsx; utils/panelLayout.ts (moveTab is in-group only)

### F-8  Dragging a panel divider is never saved, so the size is lost on relaunch
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Drag the left divider 150 px wider. 2. Wait 3 s, look at settings.json. 3. Relaunch with that settings.json.
- **Expected**: Resized panels come back (Save layout aside, the current layout is saved as you go; usePanelLayoutState says so).
- **Actual**: `clipper.panelLayout` is absent from settings.json after the drag and the relaunch shows the default 300 px. Keyboard resizing (arrows/Home/End) is saved. Cause: on pointer up the handle calls `onChange(value, true)` with the unchanged value, `resizeGroup` returns the same layout and `set()` returns early without writing.
- **Proof**: scripts/F/p2-layout-corrupt-sizes.cjs (first two lines of proof/F/p2-layout-output.txt)
- **Suspected file**: src/renderer/src/modules/layout/components/PanelResizeHandle.tsx:62-67 with usePanelLayoutState.ts:44-50

