# Verify F: help, tips, panels, accessibility (audit run 1)

Checked at 49c9a21 in /home/user/audit-wt/area-F (detached, not pulled), stub root /tmp/claude-0/audit/stub-F (the bin symlink was in place). I ran it one app at a time under xvfb, with the fakeYT player and the Workspace fixture (7 open videos) unless a row says otherwise. Every script was written fresh: none reuses scripts/F/. Scripts are in `scripts/verify-F/` (shared helper `vlib.cjs`). Output and screenshots are in `proof/verify-F/`. For "Changed since 49c9a21?" I compared against `git diff 49c9a21 FETCH_HEAD` (rebuild/canvas @ cebb61c, PR #90).

| ID | Verdict | Final severity | Root cause file:line (@49c9a21) | Owner area | Changed since 49c9a21? | Proof |
|---|---|---|---|---|---|---|
| F-1 | CONFIRMED | **minor** (was major) | `features/help/components/HelpButton.tsx:78-102`: the button is portalled to `document.body`, which takes it out of the hidden tab's `display:none` wrapper at `routes/App.tsx:579-583`. Every tab's Layout stays mounted, so there is one TopBar per tab (`App.tsx:508`) | help/tips (HelpButton), with shell/top bar (mount per tab) | No. HelpButton.tsx and TopBar.tsx are unchanged, and the App.tsx wrapper is the same (now line 631) | scripts/verify-F/v1-help-buttons.cjs; proof/verify-F/v1-help-buttons-output.txt |
| F-2 | CONFIRMED, and wider than reported | **major** (kept) | `features/tips/components/TipCard.tsx:35-45`: a keydown listener on `window` calls preventDefault on Enter, checks no target, and ignores which tab is active. A TipCard and a `useTipsController` are mounted for every open video (`App.tsx:239`, `:531`). `useTipsController.ts:13` (`present`) searches the whole document, hidden tabs included. `turnOff` (`:39-43`) only changes the state of its own tab | help/tips | No. TipCard, useTipsController and tipRegistry are unchanged, and App.tsx still mounts them per tab (now lines 265 and 579) | v2-tip-keys.cjs, v3-tip-collateral.cjs, v3b-tips-off-other-video.cjs; proof/verify-F/v2-*.txt, v3*.txt, f2-*.png |
| NEW-F1 | CONFIRMED (new; it blocks the Space route around F-2) | minor | `features/player/hooks/usePreviewEffects.ts:34-37`: `typing()` exempts only text fields. At `:119-121` Space is mapped to play/pause with preventDefault, so Space never presses a focused button | player | No. The only change is a shuttle stop on blur (+8 lines), and the Space logic is unchanged | v3-tip-collateral.cjs step 6; v2-tip-keys-seven-videos.txt step A2 |
| F-13 | CONFIRMED (in-app zoom only) | **minor, low priority** (kept). OS scaling cannot trigger it | `modules/layout/components/PanelWorkspace.tsx:53` and `:92`: side groups use fixed px widths and nothing clamps them to the container. No application menu is set (`src/main/modules/windows/windows.ts:82`), so Electron's default View > Zoom In (Ctrl/Cmd +) is live | shell/panels | No. PanelWorkspace is unchanged. windows.ts changed only in navigation guard and crash recovery, and still sets no menu or zoom limit | v4-zoom-matrix.cjs; proof/verify-F/v4-zoom-matrix.txt, f13-*.png |
| F-10 | CONFIRMED | minor (corrupt-file half: polish) | `modules/layout/utils/panelLayout.ts:166`: saved sizes are clamped to `SIZE_LIMITS` only, never to the window. At `:159`, an id listed in `known` is treated as "closed on purpose" even for Preview/Timeline, which cannot be closed. Render is at `PanelWorkspace.tsx:53` and `:92` | shell/panels | No. panelLayout.ts and PanelWorkspace.tsx are unchanged | v5-layout-big-to-small.cjs; proof/verify-F/v5-layout-output.txt, f10-*.png |
| F-4 | CONFIRMED (spot check) | minor | `features/help/hooks/useHelpController.ts:29-40`: Esc only calls onClose, although the header comment at `:6` promises focus goes back. `routes/App.tsx:274-277` (`closeHelp`) sets state only. HelpDrawer swaps views and the focused row unmounts | help/tips | No | v6-spot-help.cjs; proof/verify-F/v6-spot-help-output.txt |
| F-6 | CONFIRMED (spot check) | minor | `features/help/utils/helpContent.ts:109` lists "⌘ B Save the part for later", but no handler for B exists anywhere in the renderer. Working keys that are not listed: Shift+N (`usePreviewEffects.ts:101`), Ctrl+; and Ctrl+R (`App.tsx:416`, `:422`) | help/tips (list). The missing B handler would belong to player/clips | No. helpContent.ts is unchanged | v6-spot-help.cjs ("F-6 Ctrl+B") |
| F-9 | CONFIRMED (spot check) | minor | `features/help/hooks/useReportMutations.ts:45-59`: `send` has no guard against a second press while the first is still sending. `utils/reports.ts:22`: `.slice(0, 2000)` counts UTF-16 units and can cut an emoji in half. `useHelpController.ts:19` and `:47-49`: `openMore("report")` resets the state but not `note` | help/tips | **Partly.** The likely duplicate retry per open video is fixed at FETCH_HEAD, because the flush moved to a single `useFlushPendingReports()` in the shell (App.tsx:613). `send`, the slice and the stale note are unchanged | v6-spot-help.cjs ("F-9"); proof/verify-F/v6-spot-help-output.txt |
| F-12 | CONFIRMED (keyboard part) | minor | `features/help/components/HelpDrawer.tsx:81-84`: the drawer is drawn over the right panel, but the content underneath is neither `inert` nor reflowed, and focus is not held inside the drawer | help/tips | No | v6b-help-shift-tab.cjs; proof/verify-F/v6b-help-shift-tab.txt, f12-help-open.png |

## Notes per item

**F-1 (minor, down from major).** I reproduced it exactly. With 7 open videos there are 7 `#ui-help-button`. The real one is 44x44 at (1337,4). The other six are 2x2 at (0,0), with tabIndex 0, visible, and neither inert nor aria-hidden. The accessibility tree lists 7 `button "Help"`. In the Tab cycle the real Help is stop 27 and stops 28-33 are the invisible ghosts. Only after those come the campaign chip (34) and Panels (35). With a single open video there is one button, and it still comes last in Tab order (stop 27, after the footer), because the portal appends it to the end of `<body>`. Settings, Panels and the campaign chip are also duplicated 7 times, but their copies sit inside `display:none`, so users never meet them. Help only leaks because of the portal.

I downgraded it because Help is still reachable by mouse and by Ctrl+/ (which the shortcuts list shows), so no function is lost. The cost is six dead Tab stops and a screen-reader list with seven "Help" buttons. One side effect: Playwright's `#ui-help-button` matches all 7 (strict-mode error), which is why the harness fixtures that click it time out. That is harness pain, not user pain. The fix is to render the portal only for the active tab, or mark the hidden ones inert. It should also stop the button landing last in Tab order.

**F-2 (major, kept; the audit's description needs correcting).**
- **What I confirmed:**
  - With a tip up, pressing Enter on the focused "Turn off tips" advances the tip, and `clipper.tips.on` stays `true`. With one video the export tip (1 of 1) closes and is marked seen, but tips stay on. With seven videos, "1 of 3" moves to "2 of 3".
  - Enter on the focused Panels button does not open the menu.
  - ArrowLeft in the Videos field moves the tip back a step.
- **Corrections to the area report:**
  - Ctrl+Enter still makes the clip ("Clip saved" toast, `f2-ctrl-enter-still-clips.png`). The tip only advances as well.
  - Enter in the Videos field still submits, because React's handler runs before the window listener. The tip advances as well.
  - So the harm is not that the loop's keys are swallowed. The harm is that Enter no longer presses any focused button.
- **New, and worse than reported:**
  - Every open video mounts its own tip controller and its own TipCard (7 in the DOM).
  - With the Workspace fixture, the visible card points at `#ui-mark-in` in a *hidden* tab (rect 0x0). It therefore sits in the top-left corner over the campaign chip, with its dotted ring around nothing (`f2-tip-card-pointing-at-nothing.png`).
  - Clicking "Turn off tips" with the mouse saves `tips.on=false`, but the six hidden cards stay mounted. Enter on Panels still does nothing afterwards (v3 step 5).
  - Switching to another open video brings the tip straight back (`f2-tip-back-after-turn-off.png`).
  - Space cannot stand in for Enter either (NEW-F1).
- **Workarounds:** Esc clears every card at once, because all of them listen on window. A relaunch after "Turn off tips" also works. Neither is discoverable, and the breakage happens in the normal multi-video session. That is why I kept it at major.

**NEW-F1 (minor, player).** Space on any focused button (Panels, "Turn off tips") plays or pauses the video instead of pressing the button. Panels stayed closed and the player went to "Pause". It applies whenever a video is open. The fix is to also exempt buttons, links and role=menuitem from `typing()`, or only act when focus is in the preview or on the body.

**F-13 (minor, low priority).**
- **What can and cannot trigger it.** OS display scaling cannot trigger it: Electron sizes the window in DIP, CSS px = DIP at zoom 1, and the window minimum is 1160 DIP wide. The narrowest preview the OS can produce is therefore 528 px. Windows "Make text bigger" does not change page zoom in Chromium (not verified on a real Windows machine). The only route is in-app zoom. The app sets no menu, so Electron's default View menu provides Zoom In with Ctrl/Cmd + (resetzoom, zoomin and zoomout are present and enabled). Each press is a zoom level of +0.5, a factor of 1.2^level.
- **Measured preview width at each window size:**

  | Window width | Common screen | 144% | 173% | 189% | 207% |
  |---|---|---|---|---|---|
  | 1160 | the app's minimum | 174 px | 39 px | **0 px** | 0 px |
  | 1280 | 1080p at 150% | 257 px | 109 px | 44 px | **0 px** |
  | 1440 | MacBook Air | 368 px | 201 px | 129 px | 62 px |
  | 1536 | 1080p at 125% | 435 px | 257 px | 179 px | 109 px |
  | 1920 | 1080p at 100% | 701 px | 479 px | 382 px | 294 px |

- **Who hits it:** someone with low vision who presses Ctrl+ five to seven times on a small laptop, or someone who presses it by accident. Ctrl+0 recovers.
- **Unverified side note:** on 1366x768 and on 1080p at 150%, the work area is shorter than the 760 px minimum height, so the window would be taller than the screen. This needs a real Windows machine.

**F-10 (minor).** The realistic path is proven. On a 1920x1000 window (an external monitor), End on the left, right and timeline dividers saves `{left:560,right:560,timeline:520}`. That is accepted, because a 1920 window allows it. Relaunching with that layout:
- At 1440x900 the Workspace is 288x241.
- At 1160x760 it is 8x101, and the transport controls overlap the Export panel (`f10-1920-layout-on-1160.png`).

Today only keyboard resizing and Save layout persist sizes. Once F-8 makes mouse drags persist, this becomes common for anyone who docks a laptop, so fix F-8 and F-10 together: clamp the side widths to the container on render, not only while dragging. The corrupt-file case (`known` lists every panel but only the left group is stored) still shows only Videos and no Preview or Timeline. The Panels menu cannot bring them back, and only Reset layout does (`f10-corrupt-no-preview.png`). That needs a hand-edited file, so that half is polish.

**F-4 (minor).** After Ctrl+/ from Settings, Esc leaves focus on BODY. After opening Help with the mouse, Esc also leaves focus on BODY. After ArrowDown to "How do I make a clip?" and Enter, focus is on BODY. Unchanged at FETCH_HEAD.

**F-6 (minor).** Ctrl+B left the bank and the page unchanged, and grep finds no B handler. The list also lacks Shift+N, Ctrl+; and Ctrl+R. I did not re-test Ctrl+T, Ctrl+W, Ctrl+Shift+T or Ctrl+1-9, because another fix is removing Ctrl+T/W. Whatever that fix leaves should be added to the list, and nothing it removes should be.

**F-9 (minor).**
- **Confirmed:** I double-clicked Send report with 1,999 "a" followed by an emoji. Two pending reports were stored, both 2,000 units long and both ending in the lone surrogate 0xD83C. Coming back to Report shows the old note again (2,005 characters), ready to send a second time.
- **Fixed at FETCH_HEAD:** the "retry once per open video" item, because the flush is now `useFlushPendingReports()`, called once by the shell.

**F-12 (minor; one correction).** With Help open, Shift+Tab from the search field goes through 9 controls that sit under the drawer: Where clips go, Clip, the Export rows, Import moments, the right group menu and Export. Their centres are covered by the drawer. Forward Tab from the last Help row leaves to the footer first and reaches the covered controls on the next cycle, so the area report's "Tab walks into Export rows" holds for the cycle but not the very next stop. I did not re-check the missing focus ring on the Help search field. Its computed outline is `2px solid`, and Tailwind's `outline-none` is a transparent outline, so it is still plausible.
