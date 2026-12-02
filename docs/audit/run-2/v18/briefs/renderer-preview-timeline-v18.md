# Brief: Renderer, Preview and timeline — audit run 2 closing pass on v18.0.0 (timeline)

Owner: "Renderer: Preview and timeline". Findings with steps, proof and user stories: `docs/audit/run-2/v18/v18-timeline.md`; scripts `run-2/v18/scripts/v18-timeline/` (`bash run.sh tN-*.cjs`), proof `run-2/v18/proof/v18-timeline/`. Base: current `rebuild/canvas`. PR into `rebuild/canvas` with `[skip release]`; R1 merges once the full `npm run check` (typecheck, tests, lint) passes on the merged tree.

## Majors (being re-checked independently; an addendum follows if confirmed — start reading them now)
- V18-T-1: zoomed in, the view re-centres on the playhead on every move; drag-scrub oscillates and lands far from the pointer; clicks shift the ruler.
- V18-T-2: Ctrl+wheel / pinch zoom is not anchored on the pointer and drifts each step.

## Minor
1. **V18-T-3** Scissors: a second click earlier than the first wipes the range; it should make start..end whichever side. Likely `setRange` setting start then end from stale text (`useClipRangeState.ts:67-80`, `useTimelineController.ts` `setRange`). Set both at once, ordered.
2. **V18-T-4** Select range: dragging an edge past the other clears the range (same cause). Swap edges instead.
3. **V18-T-5** the clip being built never uses free space for its label (an 18 px bar showing "P" on a 2 h video); give it the same free-space naming as made/waiting clips.
4. **V18-T-6** made clips within ~2 min of each other on a long video overlap and their outside labels print over each other; lay labels out without collisions.
5. **V18-T-7** Flag, Range and Scissors do nothing when pressed on a made or waiting clip bar; tools must work anywhere in the timeline (Liam's ask in #120).
6. **V18-T-8** the zoom slider is press-only (thumb drag does nothing) and its track is 3 px high; make it draggable with a 44 px hit area.

## Polish
7. **V18-T-9** zoom 70–100 (10 min) and 90–100 (2 h) all show the same 30 s window; spread the scale so every step changes the view.
8. **V18-T-10** Help "How do I zoom the timeline?" says "− and + at the bottom right"; they are at the top right (`helpContent.ts:258`). (Owned by Start, Settings and Help if helpContent is theirs; one-line change, include it here.)
9. **V18-T-11** Zoom tool cursor stays zoom-in while Alt is held; show zoom-out.
10. **V18-T-12** tool letter keys fire while the Help drawer is open; ignore them while any drawer or dialog has focus.
11. **V18-T-13** relaunch resets tool and zoom (range, flags, playhead kept). Not a bug unless the decisions say otherwise; leave it.

Definition of done: a test per item with a **negative control** (revert, fail, restore) noted in the PR; re-run the matching `tN` scripts on your build and attach output; full check green; no GitHub Actions; reply to "Planning: Full functional audit" with the PR link. Not verified against real YouTube.

## Addendum: both majors CONFIRMED (independent re-run, `v18/verify-T.md`, script `v18/scripts/verify-v18-T/vt.cjs`) — do these first
- **V18-T-1 (major)** `useTimelineController.ts:66` `windowFor(duration, zoom, s.focus ?? playhead)`: +, −, slider and keys leave `focus` null, so the window re-centres on the playhead every move (`timelineAxis.ts:34`). A 30%→70% drag on a 4 h video ends at 7016 s instead of 7384 s. Fix: set the focus when zooming by any route, and freeze the window during a scrub/drag so the pointer maps to a fixed axis (same idea as B-3).
- **V18-T-2 (major)** `useTimelineController.ts:210-212` `s.setFocus(at); tools.zoomBy(...)` centres on the pointer time instead of keeping that time under the pointer (time under a fixed pointer drifts 2878 → 278 s). Fix: anchor zoom so the time under the pointer stays under the pointer at every step, including at max zoom.
Tests: drag-scrub lands within 1 s of the pointer time at every zoom; Ctrl+wheel with a fixed pointer keeps the time under it within one pixel's worth; negative controls for both.
