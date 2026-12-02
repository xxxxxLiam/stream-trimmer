# Brief: Renderer, Preview and timeline — audit run 4, area B

Owner: "Renderer: Preview and timeline". Findings: `docs/audit/run-4/areas/area-b.md` (scripts `run-4/scripts/B/`, proof `run-4/proof/B/`). B3-1..B3-3, V18-T-9 and B2-9 held; every B, B2 and V18-T streak item re-ran as fixed. PR into `rebuild/canvas` with `[skip release]`; R1 merges once full `npm run check` passes on the merged tree. Negative control per fix; reply to "Planning: Full functional audit" with the PR link.

1. **B4-1 (minor, regression from 40263a8)** a new clip's name is invisible when its bar overlaps an earlier clip: the label colour is `rgba(0,0,0,0)` and the stacked-bar change removed the outside label (`ClipsLane.tsx:200`, `:120`). A stacked bar keeps a readable name (inside or outside).
2. **V18-T-6 rest (minor)** 18 px minimum-width bars still overlap by ~5 px at Fit.
3. **B4-2 (polish)** on a video with no transcript, Ctrl+F leaves focus on the tab and typed letters change tools. Focus the empty-state message (or keep focus out of the tool keys' reach).
