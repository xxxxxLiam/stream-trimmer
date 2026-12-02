# Planning: Reduce Clipr storage use / Improve timeline zoom

- Both resolved 2026-11-29.
- Storage: audit of everything Clipr writes to disk (real 20.0.6 build unpacked and launched three times), ranked savings, six items. Liam's change: leftovers deleted after 1 day. Engine did items 1 to 5, Renderer item 6.
- Timeline zoom: Cmd + and Cmd − zoom the timeline, Shift Z fits it. Build handed to Renderer. The trackpad pinch feel is on the Mac test list.
- Related: `docs/plans/storage-efficiency-plan.md`, `docs/plans/timeline-zoom-plan.md`, `docs/briefs/renderer-timeline-zoom.md`, `docs/plans/mac-test-list.md`.
