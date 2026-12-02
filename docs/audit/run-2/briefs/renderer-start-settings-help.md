# Brief: Renderer: Start, Settings and Help — audit run 2 fixes (Help, tips, Start)

Owner: **Renderer: Start, Settings and Help**. Branch off the latest `rebuild/canvas` (main has been merged back after v15.0.0), PR into it, `[skip release]`, `npm run check` on the exact pushed tree. Liam wants each fix PR merged as soon as its check passes.
Evidence: `docs/audit/run-2/areas/area-f.md` (Run 1 table and F2-*), scripts `run-2/scripts/F/` (n1–n8 and the re-run run 1 scripts), proof `run-2/proof/F/`. Audited at 150c05f; your Help answer rework (#102) landed after it, so first check which of these it already fixed and say so.

**Files:** `features/help/**`, `features/tips/**`, `features/start/components/**` (the Ctrl V chip only).

1. **F2-1 (minor)** "Turn off tips" only turns tips off in the current video; another open video shows "1 of 3" again (saved `tips.on` is false; a relaunch fixes it). `useTipsController` keeps its own state per video: read and write one shared state.
2. **F-16 (polish, still broken)** Replay tips shows no tip until Help is closed: close Help, then start them. The update pill's "downloading" state is out of scope unless the Engine sends it.
3. **Help search and answers (F-5, F-6 partly fixed; F2-4 polish)** No answer for transcript, speed, quota, layout or panels; "lut" matches "sign in"; the Undo answer says 5 s but the spec is 8 s (decisions-current.md "Making clips"); the Shortcuts list still differs from the real handlers in the ways F.md lists.
4. **F2-3 (polish)** Report a problem: show a counter and stop at 2,000 characters; Send report is disabled while the note is empty.
5. **F2-5 (polish)** Esc from Help returns focus to the Help button, not the control that was focused before Help opened.
6. **F2-8 (polish)** The Start screen's "Ctrl V" chip uses `opacity-70`; CLAUDE.md: tokens, never opacity modifiers on text. Use `fg-dim`.
(F2-2, the "press Ctrl B" sentence in the empty Export panel, goes with the Ctrl B fix in the Export and History brief.)

Definition of done: each fixed with a test and a **negative control** listed in the PR body; reply to Planning: Full functional audit with the PR link.
