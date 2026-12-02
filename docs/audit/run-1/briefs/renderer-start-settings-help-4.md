# Brief: Renderer: Start, Settings and Help — audit run 1 fixes (part 4: Help and tips)

Owner: **Renderer: Start, Settings and Help** (same rules). Do after part 3 (the 360p blocker). Evidence: `docs/audit/run-1/areas/area-f/index.md`, `verify/F.md`, scripts `scripts/F/`, `scripts/verify-F/`, proof `proof/F/`, `proof/verify-F/`. Paths under `src/renderer/src/`, lines at 49c9a21. Spec: docs/plans/help-content-plan.md, docs/plans/first-use-tips-plan.md, decisions-current.md "Help, tips and reports".

**Files you own for this part:** `features/help/**`, `features/tips/**`. The Shell and panels thread makes the top bar and tips host mount once (no more one per open video); build on that.

## 1. Tips (F-2 major, F-3 minor, F-16 polish)
- **F-2** `TipCard.tsx:35-45` listens on the window, cancels every Enter and takes arrows, regardless of focus or which video is shown; `turnOff` (`useTipsController.ts:39-43`) only affects its own card. Keyboard users can't turn tips off (Enter on "Turn off tips" advances the tip), Enter on any focused button does nothing. Fix: the card handles keys only when focus is inside it; "Turn off tips" turns them off everywhere at once.
- **F-3** Tips don't complete on the real action (pressing I does nothing), there's no Skip step, and the copy says "Cut" for the Clip button. Per first-use-tips-plan.md: completed by the real action, Skip step and Turn off tips, the app's real words.
- **F-16** Replay tips shows nothing until Help is closed; close Help and start them. (The update pill's other states are out of scope unless the Engine sends them.)

## 2. Help drawer (F-1 minor, F-4, F-5, F-6, F-9, F-12 minor)
- **F-1** `HelpButton.tsx:78-102` portals to body (escaping hidden wrappers) and sits last in Tab order. Render it in the top bar's own order.
- **F-4** Focus drops to body when Help closes or changes view (`useHelpController.ts:29-40`, `App.tsx:274-277`): return focus to the control that opened it / the view's heading.
- **F-12** The open drawer covers Export and the Clip button but Tab walks into them (`HelpDrawer.tsx:81-84`): keep focus inside while open (same as Settings), and give the Help search, video search and report box a visible focus ring (Frost focus ring, tokens only).
- **F-5** Search finds nothing for cookies, sign in, 1080p, undo or key names; the sign-in page isn't searchable. Add synonyms per help-content-plan.md and index the sign-in page and shortcuts.
- **F-6** Shortcuts list shows Ctrl/⌘B, which nothing handles (`helpContent.ts:109`), and omits Shift+N, Ctrl+; and Ctrl+R. Make the list match the real key handlers (consider a test that reads the list against the handlers).
- **F-9** Double-click Send report files two reports (`useReportMutations.ts:45-59`), the 2,000-character cut splits an emoji (`reports.ts:22`), the old note stays (`useHelpController.ts:19,47-49`). Guard the second send, cut on a character boundary, clear after sending.

## Definition of done
- Each ID fixed; `scripts/verify-F/v2-tip-keys.cjs`, `v3-tip-collateral.cjs`, `v6-spot-help.cjs`, `v6b-help-shift-tab.cjs` show the expected results.
- A renderer test per fix, each with a **negative control** (revert, fail, restore), listed in the PR body. PR into `rebuild/canvas` with `[skip release]`.
- Reply to Planning: Full functional audit with the PR link.
