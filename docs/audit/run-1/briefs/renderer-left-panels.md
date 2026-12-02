# Brief: Renderer: Left panels — audit run 1 fixes (part 1, core loop)

Owner: **Renderer: Left panels** (Sonnet medium). Rules: `docs/briefs/renderer-rebuild/00-common-rules.md`. Branch off `rebuild/canvas`, PR into `rebuild/canvas`, `[skip release]` in every commit subject, `npm run check` passes on the exact pushed tree. Behaviour fixes only; don't redo the parity layout work.

Evidence: `docs/audit/run-1/areas/area-b.md`, re-check `docs/audit/run-1/verify/verify-b.md`, scripts `scripts/B/` and `scripts/verify-B/`, screenshots `proof/B/` and `proof/verify-B/`. Renderer paths below are under `src/renderer/src/`.

**Files you own for this brief:** `features/workspace/**` (WorkspaceContext, VideosPanel, useVideosController), `features/markers/**`. (The timeline and transcript belong to the Preview and timeline brief; the Start screen to the Start, Settings and Help brief.)

## Bugs, grouped by root cause

### 1. Pasting links into the Videos list (B-5 minor, B-6 minor)
- **B-5** A link without `https://` (`m.youtube.com/watch?v=…`, `music.youtube.com/…`, `youtu.be/…`) pasted into the Videos search becomes a search pill. Fix: recognise any YouTube host with or without a scheme as a link and open it.
- **B-6** A non-YouTube or channel link pasted into Videos sends the user to the Start screen and strands them there. Fix: stay in the workspace and say in one line under the search what's wrong ("That isn't a YouTube video link"), nothing else changes.

### 2. What a video remembers (B-11 minor)
- The picked In/Out (not yet locked) is lost on relaunch; flags and locked sections persist. The saved video record holds only locked sections (`WorkspaceContext.tsx:41-42,496`). Fix: save the picked range per video with the rest (and the playhead if cheap), and restore it on open.

### 3. Leftover browser shortcuts (B-13 minor)
- Ctrl+W removes the open video with no prompt and drops its In/Out; Ctrl+T opens the Start screen; Ctrl+Shift+T restores a row without its In/Out (`WorkspaceContext.tsx:291-307`, confirm only when there are locked sections `:216-225`). There are no video tabs any more (decisions-current.md "One source video open at a time"). Fix: remove the Ctrl+T/W/Shift+T handler. Removing a video stays on the Videos list's own control.

### 4. Removing a flag (B-9 minor)
- There is no way to remove a flag. Fix: in the Markers list, a row hover ✕ (shared `RowIconButton`, label "Remove flag") and Delete/Backspace on the focused row. Removing a flag that belongs to a range keeps the range.

## Definition of done
- B-5, B-6, B-9, B-11, B-13 fixed; `scripts/verify-B/v-minors.cjs` and the B scripts for B-5/B-6/B-9 now show the expected results.
- One renderer test per bug (`npm run test:renderer`), each with a **negative control**: revert the fix, watch it fail, restore. List them in the PR body.
- More fixes for this thread may follow from other audit areas as a part 2 brief; keep this PR to these IDs.
- Reply to Planning: Full functional audit with the PR link when done.
