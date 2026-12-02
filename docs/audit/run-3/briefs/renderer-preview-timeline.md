# Brief: Renderer, Preview and timeline — audit run 3, area B

Owner: "Renderer: Preview and timeline". Findings: `docs/audit/run-3/areas/area-b.md` (scripts `run-3/scripts/B/`, proof `run-3/proof/B/`). B2-1, B2-2, V18-T-1, V18-T-2 and most minors held; run 1's B-4, B-5 now fixed. PR into `rebuild/canvas` with `[skip release]`; R1 merges once full `npm run check` passes on the merged tree.

1. **B3-1 (minor)** an O pressed before the In discards the In; the Out is stored but shown as a dash. O before I should set Out and keep (or ask for) the In; the readout shows what's stored.
2. **B3-3 (minor)** Ctrl+F ("Search the transcript") does nothing unless the Transcript tab is open, and typed letters then fire tool keys and drop flags. Ctrl+F opens the Transcript tab and focuses its search.
3. **V18-T-6 rest (minor)** labels no longer collide, but 18 px bars still stack at Fit on a long video.
4. **V18-T-9 rest (polish)** zoom 90 and 100 look the same on a 10-minute video.
5. **B3-2 (polish)** Esc during a Select range drag doesn't cancel it.
6. **B2-9 (polish, open since run 2)** Ctrl+Enter over the 10-minute cap says nothing: show the same line the dimmed Clip hover shows.
(V18-T-13, tool and zoom reset on relaunch, stays unless the decisions say otherwise.)

Definition of done: a test per item with a negative control noted in the PR; full check green; reply to "Planning: Full functional audit" with the PR link.
