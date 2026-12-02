# Brief: Renderer, Start, Settings and Help — audit run 4, area F

Owner: "Renderer: Start, Settings and Help". Findings: `docs/audit/run-4/areas/area-f.md` (scripts `run-4/scripts/F/`, proof `run-4/proof/F/`). F3-1, F3-2, F3-3, F3-6, F3-7 held. PR into `rebuild/canvas` with `[skip release]`; R1 merges once full `npm run check` passes on the merged tree. Negative control per fix; reply to "Planning: Full functional audit" with the PR link.

1. **F4-1 (minor, regression from the F3-4 fix)** after a failed update download the pill says "Downloading update 60%" forever; it's cleared on ready/none/manual/available but not on error. Clear it (or show the error state) on error.
2. **F4-2 (minor)** with Help open, Ctrl+, opens Settings on top; the first Esc closes the hidden Help underneath and Settings stays. Make Ctrl+, swap drawers the way the Help button does (one right drawer at a time), and Esc close the top one.
3. **F4-3 (polish, rest of F3-5)** "text bigger", "large text", "font size" find the timeline zoom answer, which says nothing about window text size. Add a short window-zoom answer (Ctrl/Cmd + and −) and point those words at it.
4. **Lead (polish, check)** the "Done with this video" button is 36x36, under the 44 target (CLAUDE.md).
