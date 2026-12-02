# Brief: Renderer, Start, Settings and Help — audit run 3, area F (Help, report, pills) + E3-1

Owner: "Renderer: Start, Settings and Help". Findings: `docs/audit/run-3/areas/area-f.md` (scripts `run-3/scripts/F/f3-*.cjs`) and `areas/E.md` (E3-1). Run 2's F2-1..F2-8 held; run 1's F-5, F-10, F-13, F-16 are now fixed. PR into `rebuild/canvas` with `[skip release]`; R1 merges once full `npm run check` passes on the merged tree.

1. **F3-1 (minor)** Ctrl+Enter in the Report note or the Help search box makes a real clip behind the drawer (count 2 → 3, "Done for today"). Ctrl+Enter must not reach the clip handler while focus is in a text field or a drawer (Ctrl+B, Ctrl+Z, Delete, Space, I, O are already ignored there).
2. **E3-1 (minor)** the Start fresh dialog and the shell `main` each appear 3 times in the DOM (three `#ui-start-fresh` ids, three modal dialogs). Mount them once.
3. **F3-2 (polish)** focus drops to BODY when Send report is pressed and stays there on the Sent page: move it to the Sent heading.
4. **F3-3 (polish)** closing Help while a report is sending hides the Sent result and clears the note: keep the result (or a toast) and keep the note until it has been sent.
5. **F3-4 (polish)** the update pill vanishes on a "checking"/"error" status mid-download and shows "NaN%" without a percent: keep the last good state, and show no percent when there is none.
6. **F3-5 (polish)** Help search finds nothing for "zoom in", "text bigger", "large text", "font size": add them to the zoom answer's keywords.
7. **F3-6 (polish)** the shortcut list omits Ctrl B (works; named in the empty Export panel): add it.
8. **F3-7 (polish, likely)** `Row.tsx:18` dims row text with `opacity-55`, against the CLAUDE.md rule (disabled text uses the `disabled` token). Use the token.
(F2-5 — Esc returns focus to the Help button — stays as it is unless decisions say otherwise.)

Definition of done: a test per item with a negative control noted in the PR; re-run the f3 scripts; full check green; reply to "Planning: Full functional audit" with the PR link.

## Addendum (from Engine, PR #165)
9. **E3-4 (minor)** the crash note lives at the top of Export, so a renderer crash on the Start screen (no video open) comes back with no note and no Send report. Show the crash note on the Start screen too.
