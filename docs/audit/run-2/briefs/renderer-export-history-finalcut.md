# Brief: Renderer: Export and History — audit run 2 fixes (Final Cut documents)

Owner: **Renderer: Export and History**. Branch off the latest `rebuild/canvas`, PR into it, `[skip release]`, `npm run check` on the exact pushed tree; merged as soon as check passes. Final Cut is Liam's top priority.
Evidence: `docs/audit/run-2/areas/area-d/index.md`, re-check `run-2/verify/D.md` (failing tests ready: `scripts/verify-D/v-d23-plan-in-editor.test.mts`), proof `run-2/proof/verify-D/`. Plan: `docs/briefs/editor-import-layouts.md` (Liam's approval: decisions-current.md:63). Paths under `src/renderer/src/`, lines at 150c05f (unchanged at de755ce).

**Files:** `shared/utils/fcpxml.ts`, `features/handoff/**`, `shared/hooks/useEntryActions.ts`, the handoff lines in `routes/App.tsx` (`:429`). Campaign form, looks and the layout preview are in the Start, Settings and Help brief.

1. **D2-3 (major)** History › In editor uses the active campaign's settings: a Nova clip reopened while Acme is active goes to Acme's library, event and layout (`useEntryActions.ts:18,26`, `inEditor.ts:28`). Use the clip's own campaign (`entry.campaignId`) every time.
2. **D2-1 (minor; major if the Mac shows a new collection per clip)** Layouts A and C differ from the preview and the plan's fallback is done wrong: the smart collection is "<title> projects" and matches only this document's clip (`fcpxml.ts:736,778-782`), and the keyword collection drops the comma while the smart collection keeps it (`:733`). Per the plan: one folder per source video with one spelling; the smart collection named exactly like the keyword collection and matching every project from that video (by video name, not clip name), so re-imports merge instead of adding one per clip.
3. **D2-2 (minor)** Layout D with a blank Event writes "Clips" (`fcpxml.ts:791`); the plan and preview say "Export".
4. **Names and overwrites (D2-6, D2-7, D2-9 minor)** In editor names a re-sent clip "X - X.mp4" / project "X X.mp4"; Make this clip names the Final Cut clip "B01 - name" and two videos' B01 moments overwrite each other's .fcpxml (`App.tsx:429`, `fcpxml.ts:1078`, `src/main/features/editor/services/editorOpen.ts:335` — ask Engine if the main side needs a change); a reused name overwrites an older clip's .fcpxml. One name everywhere (the clip's name), and a document name that never collides (add the repeat suffix as the file does).
5. **D2-8 (minor)** In editor gives no answer on the History tab: show the result/failure on the History row too.
6. **"Raw" keyword (likely, minor)** Every raw clip carries `<keyword value="Raw"/>` (`fcpxml.ts:893`), probably making a "Raw" folder even in "no folders". Drop it unless the plan asks for it.

Definition of done: each fixed with a test and a **negative control** listed in the PR body; every generated document still DTD-valid; `v-d23-plan-in-editor.test.mts` passes; "not verified in Final Cut" in the PR; reply to Planning: Full functional audit with the PR link.
