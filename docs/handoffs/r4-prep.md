# R4 prep (Preview and timeline), 2026-11-24
Status: waiting on R2 PR 1 (slot API) and R1 tokens in rebuild/canvas (still equal to main at cdd2bdc).
Engine merged (#23-28): word timings (vtt.ts VttLine.words, hand-made captions have none -> no snapping), clip names (services/clipNames), storyboards (infoRoutes returns `storyboards: StoryboardLevel[]`; pickLevel/frameInterval in storyboards.ts).
Files R4 replaces: features/player/components/{PreviewPanel,PlayerControls,Timeline}.tsx, features/clips/components/{MarkBar,SegmentList}.tsx.
Build order: PR A Preview (header, transport A, J K L, loop, full screen, end card) -> PR B Timeline header + Clip split button + lanes -> PR C tools + joined fold.
Fixtures: Acme, "Podcast #214, the long talk", Honest Version 1:12:04-1:12:46.
