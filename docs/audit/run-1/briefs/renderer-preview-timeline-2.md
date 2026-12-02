# Brief: Renderer: Preview and timeline — audit run 1 fixes (part 2: clip name on the lane, Clip menu)

Owner: **Renderer: Preview and timeline** (same rules as part 1). Evidence: `docs/audit/run-1/areas/area-c/index.md`, `verify/C.md`, proof `proof/C/`, `proof/verify-C/`. Paths under `src/renderer/src/`, lines at 49c9a21.

**Files you own for this part:** `features/player/components/ClipsLane.tsx`, `features/player/components/ClipButton.tsx`, `shared/components/SplitButton.tsx`.

- **C-1 (lane half, major)** The clip name on the Clips lane is a plain `<span>` (`ClipsLane.tsx:38-48`): it can't be renamed and the suggestion is display-only. decisions-current.md "Making clips": "clips are named automatically and renamed on the timeline". Fix: double-click or Enter on the label edits it in place (Esc cancels, Enter saves), with the naming rule's plain error under it; the edited name is the clip's name that the Export and History thread's part 2 saves as the file. Agree the name field with them.
- **C-10 (minor)** The destination arrow is dimmed with Clip and gives no reason (`SplitButton.tsx:53-61`). The destination is a setting, so the arrow stays usable while Clip is dimmed.
- **C-11 (minor)** Destination menu keyboard: focus isn't moved in, Esc from the arrow does nothing, focus is lost on close (`ClipButton.tsx:41-48`). Fix: focus the ticked item on open, arrows move, Esc closes and returns focus to the arrow.

Definition of done: each fixed with a renderer test and a **negative control** (revert, fail, restore) listed in the PR body; PR into `rebuild/canvas` with `[skip release]`; reply to Planning: Full functional audit with the link.
