# Brief: Engine, Transcript, names, dubs, handoff — audit run 2, area C names

Owner: "Engine: Transcript, names, dubs, handoff". Findings: `run-2/areas/C.md` (C2-7, C2-13); scripts `run-2/scripts/C/n1-lanename.cjs`, `n2-names-tabs.cjs`, `x1-collide.cjs`. PR into `rebuild/canvas` with `[skip release]`; R1 merges once check passes.

1. **C2-7 (minor, run 1 C-2 remainder)** With no transcript line near the range the lane suggests `Podcast 214 1` (three words, which the naming rule refuses) while the file, row and History are `Podcast Long`. Fallback in `clipNames.ts:137-138`. One two-word name: the lane's suggestion is the name the file gets (repeats `… 2`, `… 3` stay valid).
2. **C2-13 (polish)** When `Acme/Podcast Long.mp4` already exists (not in History) the file is saved as `Podcast Long 2.mp4` but the row, History and project say `Podcast Long` (`filesService.ts` de-dupe). Return the final name from the save so every place shows it (the Export and History thread reads it from the save result).

Definition of done: a test per item with a negative control noted in the PR; `npm run check` green; reply to "Planning: Full functional audit" with the PR link.
