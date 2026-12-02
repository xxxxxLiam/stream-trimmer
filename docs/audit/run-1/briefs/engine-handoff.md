# Brief: Engine: Transcript, names, dubs, handoff — audit run 1 fixes (Final Cut first)

Owner: **Engine: Transcript, names, dubs, handoff** (Sonnet medium). Branch off `rebuild/canvas`, PR into `rebuild/canvas`, `[skip release]` in every commit subject, `npm run check` passes on the exact pushed tree. Final Cut is Liam's top priority.

Evidence: `docs/audit/run-1/areas/area-d/index.md`, re-check `docs/audit/run-1/verify/verify-d.md`, scripts `scripts/D/` and `scripts/verify-D/`, proof `proof/D/` and `proof/verify-D/`. The report's "For Liam's Mac" checklist is what can't be proven here.

**Files you own for this brief:** `src/common/utils/fcpLook.ts` (+ its fixture/tests), `src/main/features/editor/**`, `src/main/ipc/editorHandlers.ts`. (The renderer handoff sending is in the Export and History brief; the campaign form and saved looks in the Start, Settings and Help brief.)

## Bugs, grouped by root cause

### 1. Look parser accepts exports it can't carry (D-6 major, D-15 parser half)
- **D-6** A look export whose clip has a connected clip or title is accepted, then makes every generated project malformed or invalid XML: `fcpLook.ts:62` stops at the first `</asset-clip>` (so a nested one cuts it short) and `:74-97` carries over only filter refs (a title's effect ref dangles). Fix: parse the spine's first clip with a real XML parse (balanced elements), keep only the clip's own adjust-transform/scale, colour and audio filters, drop connected clips/titles, and carry every ref the kept filters use. If nothing usable is left, return the existing plain-word error. Every generated project with any accepted look must validate against the bundled DTD (version attribute aside).
- **D-15 (parser)** The scale regex misreads some values (see D.md D-15); fix with the parse above.

### 2. Editor IPC writes anywhere (D-12 minor)
`editor:writeFcpxml` and `editor:copyFiles` write anywhere; `editor:pathExists` and `editor:reveal` take any path (`editorOpen.ts:323,353,385,409`, `editorHandlers.ts`). Fix: validate in the handler against the save roots (`src/main/shared/utils/pathSafety.ts`, same rule as `clip:save`), and allow `.fcpbundle` libraries only from the picker.

### 3. Picking and opening the editor (D-11 minor, D-16 minor/likely)
- **D-11** Premiere discovery prefers "Adobe Premiere Pro CC 2019" over "Adobe Premiere Pro 2025" on Windows and Mac (`editorDiscoveryWin.ts:43`, `editorOpen.ts:78`): sort by the year as a number, newest first.
- **D-16** Premiere is handed the raw .mp4 as a document with no Show in folder (`editorOpen.ts:52`). decisions-current.md "Handoff": an editor that can't take a project opens and shows the file in Finder/File Explorer. Return `{opened, revealed}` so the renderer can say what happened.
- Make every open path return a plain reason on failure ("Final Cut Pro isn't installed", "Couldn't find the Final Cut library", "Editor handoff works on Mac and Windows") — the Export and History brief shows it on the row (D-3).

## Definition of done
- D-6, D-11, D-12, D-15 (parser), D-16 fixed; `scripts/verify-D/` shows the expected results (d6 fixtures produce valid projects or a plain refusal).
- Tests in the main/common suites: look fixtures with a connected clip, a title, nested asset-clips, and 1.10–1.13 exports, each producing a DTD-valid project; IPC path refusal; Premiere year sort; open result shapes.
- **Negative control for every fix:** revert, watch the test fail, restore. List each in the PR body.
- Final Cut itself can't run here: say "not verified in Final Cut" in the PR and keep D.md's Mac checklist current.
- Reply to Planning: Full functional audit with the PR link when done.

## Addendum (area C): clip-name session (C-2, minor)
Offline name suggestions for the open video are evicted once more than four videos are open (`src/main/features/engine/services/clipNames/clipNameSession.ts:12` `MAX_VIDEOS`), and the title fallback isn't cut to two words (`clipNames.ts:131`). Fix: never evict the open video (evict least recently used others), and cut the fallback to two words per auto-name-plan.md. Test + negative control. Evidence `areas/C.md` C-2. Files: `src/main/features/engine/services/clipNames/**`.
