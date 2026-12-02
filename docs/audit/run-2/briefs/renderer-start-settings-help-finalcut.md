# Brief: Renderer: Start, Settings and Help — audit run 2 fixes (looks and layouts)

Owner: **Renderer: Start, Settings and Help**. Same rules as the run 2 Help brief. Do this one first (Final Cut is Liam's priority).
Evidence: `docs/audit/run-2/areas/area-d/index.md`, `run-2/verify/D.md` (failing test `scripts/verify-D/v-d24-migrate.test.mts`), proof `run-2/proof/verify-D/`. Plan `docs/briefs/editor-import-layouts.md`.

**Files:** `shared/utils/fcpLooks.ts`, `features/campaigns/hooks/CampaignContext.tsx`, `features/settings/**` (Layout row, FinalCutLook), `importLayouts.ts` (preview). The FCPXML writing is in the Export and History brief.

1. **D2-4 (major)** One unreadable old pasted look (even a switched-off one) stops the look migration forever: `fcpLooks.ts:147-152` returns `migrated:false`, `CampaignContext.tsx:135-142` never sets the flag, and `EditorHandoff.tsx:118-119` ignores `fcpLookId` until it does, so every look picked in the form is silently ignored while the form shows it. Fix: skip unreadable or switched-off leftovers (keep their text aside), complete the move, and never let the migration flag gate a look picked in the new form. If a switched-on old look couldn't be read, say so once on that campaign's look row.
2. **D2-5 (minor)** A campaign that never had its own Final Cut settings follows whatever layout another campaign picks last. Give it the default layout (A) until it chooses.
3. **D2-10 (polish)** The layout preview shows old example names, "Downloads/Clipr" as the library when none is chosen, and "Sept" where the event says "Sep"; the Layout list's arrow keys don't work; Esc in the list closes the whole Settings drawer (it should close only the list).
4. **D-15 (partly fixed)** A TextEdit .rtf look is saved as "TextEdit copy.rtf": name it from the file without the extension and the "copy" suffix, or from the project name inside.

Definition of done: each fixed with a test and a **negative control** listed in the PR body; `v-d24-migrate.test.mts` passes; reply to Planning: Full functional audit with the PR link.
