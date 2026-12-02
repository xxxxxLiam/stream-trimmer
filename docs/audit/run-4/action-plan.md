# Run 4 action plan

| Brief | Owner | IDs | Status |
|---|---|---|---|
| briefs/finalcut-run4.md | Export and History (D4-1); Start, Settings and Help (D4-2, D4-3) | D4-1..D4-3 (D4-4 withdrawn) | merged #171, #173 |
| briefs/renderer-start-settings-help.md | Start, Settings and Help | F4-1..F4-3, 44px Done button | merged #173 |
| briefs/renderer-preview-timeline.md | Preview and timeline | B4-1, B4-2, V18-T-6 rest | merged #172 |
| briefs/renderer-export-history.md | Export and History | C4-1..C4-5, E4-1, E4-2 | merged #174 |
| briefs/renderer-start-settings-campaigns.md | Start, Settings and Help | A4-1 (major, confirmed), A4-2..A4-5, A3-6 rest | merged #180 |

Each fix carries a negative control (revert, watch the test fail, restore). R1 merges into `rebuild/canvas` after a full `npm run check` on the merged tree. Main goes through Release only, when all in-flight builds are merged.

Not in a brief: A-17 and E-15 (internal, no UI effect), G3-2/G2-6/G-4 (Liam), D3-4 (Planning feature).
