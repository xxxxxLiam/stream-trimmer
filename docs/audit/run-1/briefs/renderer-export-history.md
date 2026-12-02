# Brief: Renderer: Export and History — audit run 1 fixes (part 1: Final Cut sending)

Owner: **Renderer: Export and History** (Sonnet medium). Rules: `docs/briefs/renderer-rebuild/00-common-rules.md`. Branch off `rebuild/canvas`, PR into `rebuild/canvas`, `[skip release]` in every commit subject, `npm run check` passes on the exact pushed tree. Final Cut is Liam's top priority.

Evidence: `docs/audit/run-1/areas/area-d/index.md`, re-check `docs/audit/run-1/verify/verify-d.md`, scripts `scripts/verify-D/v-handoff-day.cjs` and `v-history-ipc.cjs`, proof `proof/verify-D/`. Renderer paths below are under `src/renderer/src/`.

**Files you own for this brief:** `features/handoff/**` (EditorHandoff.tsx and utils), `shared/utils/fcpxml.ts`, `shared/hooks/useEntryActions.ts`, `features/clips/**`, `features/downloads/**`, and in `routes/App.tsx` only the handoff-result wiring around `:70` and `:347-353` (the Start, Settings and Help thread edits App.tsx's Start/crash wiring; keep to your lines and rebase on theirs). The campaign form, Event default and saved looks are in the Start, Settings and Help brief; the FCPXML parser and editor IPC in the Engine handoff brief.

## Bugs, grouped by root cause

### 1. What goes into each Final Cut project (D-1 major, D-5 major)
- **D-1 (document side)** The campaign's saved Event is never read: the event is always named after the source video (`EditorHandoff.tsx:100,159-161,319-321`), and there's only a "Raw" keyword, no keyword collection per source video (`fcpxml.ts:713`). Spec (decisions-current.md "Settings"): Library and Event per campaign, Event defaults to the campaign name, **each source video gets a keyword collection inside the event**. Fix: event = the campaign's Event (or the campaign name when blank); keyword = the source video's title.
- **D-5** Session batches are keyed by campaign and folder (`EditorHandoff.tsx:264`) and the whole batch is written into every document (`:324`): a clip from video A lands in video B's event and every send re-imports earlier clips. No spec asks for a batch (flow-handoff: one clip at a time is the core; approved-audit drops "send all"). Fix: one document per clip, holding only that clip, its project and its keyword.

### 2. Handoff failures are silent (D-3 major)
`EditorHandoff.tsx:247` publishes the result, but the only listener (`:450`) is inside a panel nothing mounts, and `App.tsx:347-353` drops it; "not installed", a missing library and "Mac or Windows only" all show just "Clip saved". Fix: show the engine's plain reason on the clip's Export row in error red (one sentence, 1px error border, no fill per CLAUDE.md), with **Show in folder** and **Send to another editor** (the Clip menu's list). When the editor can't take a project (CapCut, Premiere), the row says it opened the editor and showed the file.

### 3. "In editor" on a row (D-7 minor)
`useEntryActions.ts:24` checks the stored setting instead of the Clip-menu destination (`withDestination` is private to `App.tsx:70`), so it only reveals the file. Fix: send that clip to the current Clip-menu editor (same path as a new clip), or reveal when the destination is Save to folder.

## Definition of done
- D-1 (document), D-3, D-5, D-7 fixed; `scripts/verify-D/v-handoff-day.cjs` shows the campaign's Event, a keyword per source video, one clip per document, and the failure row.
- Renderer tests per fix (`npm run test:renderer`), e.g. FCPXML for two videos in one campaign, event from campaign, failure row on a rejected handoff, In editor with each destination. Generated XML must still validate against `shared/utils/fixtures/fcpxml-1.10.dtd`.
- **Negative control for every fix:** revert, watch the test fail, restore. List each in the PR body.
- "Not verified in Final Cut" in the PR. Part 2 may follow from the making-clips area; keep this PR to these IDs.
- Reply to Planning: Full functional audit with the PR link when done.
