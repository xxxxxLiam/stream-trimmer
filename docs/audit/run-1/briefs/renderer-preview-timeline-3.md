# Brief: Renderer: Preview and timeline — audit run 1 fixes (part 3: keys)

Owner: **Renderer: Preview and timeline** (same rules). Evidence: `verify/F.md` (NEW-F1), `areas/F.md` (F-15), `areas/A.md` (A-12). Paths under `src/renderer/src/`, lines at 49c9a21.

- **NEW-F1 / A-12 (minor)** Space doesn't press a focused button or switch: `features/player/hooks/usePreviewEffects.ts:34-37` treats only text fields as typing and `:119-121` takes Space as play/pause. Fix: Space plays/pauses only when focus is not on a button, switch, link, menu item or field.
- **F-15 (polish)** The Speed button overlaps Back 5 at narrow preview widths (900 px under zoom). Let the transport row wrap or drop the volume slider before overlapping.

Definition of done: test per fix with a **negative control** (revert, fail, restore) in the PR body; PR into `rebuild/canvas` with `[skip release]`; reply to Planning: Full functional audit with the link.
