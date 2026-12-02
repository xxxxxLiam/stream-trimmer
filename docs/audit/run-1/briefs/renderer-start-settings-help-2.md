# Brief: Renderer: Start, Settings and Help — audit run 1 fixes (part 2: Final Cut fields and saved looks)

Owner: **Renderer: Start, Settings and Help** (Sonnet medium). Same rules as part 1 (`renderer-start-settings-help.md`). Final Cut is Liam's top priority, so do this part first if part 1 isn't started. Spec: `docs/briefs/final-cut-look-upload.md` and decisions-current.md "Settings".

Evidence: `docs/audit/run-1/areas/area-d/index.md`, re-check `verify/D.md`, scripts `scripts/verify-D/v-migration.cjs`, `v-units.cjs`, `v-history-ipc.cjs`, proof `proof/verify-D/`. Renderer paths below are under `src/renderer/src/`.

**Files you own for this part:** `features/settings/**` (SettingsDrawer, FinalCutLook, useFinalCutLook), `shared/utils/fcpLooks.ts`, plus `features/campaigns/hooks/CampaignContext.tsx` and `shared/utils/campaigns.ts` (already yours in part 1).

## Bugs, grouped by root cause

### 1. Old looks lost on upgrade (D-4 major)
The app on main stored `clipper.editorHandoff` per campaign (since 75dd4d8) and LookEditor wrote `lookXml` into that per-campaign entry (99b4989). The migration reads `lookXml` only at the top level (`CampaignContext.tsx:133-134`), then marks it done (`fcpLooks.ts:109-110`), so a real user's look is lost with no "My look". Fix: read both shapes; each campaign with `applyLook` on and a `lookXml` gets that look (identical texts stored once as "My look", different ones as "My look", "My look 2"…); only mark migrated after the move succeeded. Seed the real per-campaign shape in the test.

### 2. Campaign form's Final Cut fields (D-1 form side major, D-8 minor)
- **D-1** Event doesn't default to the campaign name (`SettingsDrawer.tsx:61`). Fix: show the campaign name as the Event's value until edited.
- **D-8** Final Cut fields show only for the active campaign (`SettingsDrawer.tsx:58`). Fix: show them in every campaign's settings view whenever Final Cut Pro is the Clip-menu destination.

### 3. Saved looks list (D-9, D-10 minor; D-13, D-14, D-15 polish)
- **D-9** A new campaign inherits the look of the last campaign in the list, not the last look used (`campaigns.ts:461-463`, used at `:175`). Track the last look picked or uploaded.
- **D-10** The same upload twice is saved twice ("Acme grade 2") (`fcpLooks.ts:76`, `:55`). Same text → reuse the existing look.
- **D-13** The hover label on a look in use doesn't say which campaigns use it (`FinalCutLook.tsx:131`).
- **D-14** "How to make this file" has 4 steps sending people into Show Package Contents (`FinalCutLook.tsx:33`); use the brief's 3 steps exactly (the picker reads `Info.fcpxml` inside a `.fcpxmld` itself).
- **D-15 (renderer)** The error stays after a cancelled pick (`useFinalCutLook.ts`); `lookNameFromFile` wording (`fcpLooks.ts`). The parser half is the Engine's.

## Definition of done
- D-1 (form), D-4, D-8, D-9, D-10, D-13, D-14, D-15 (renderer) fixed; `scripts/verify-D/v-migration.cjs` and `v-units.cjs` show the expected results.
- Renderer tests per fix, including the migration from the real per-campaign shape and the flat shape, each with a **negative control** (revert, fail, restore), listed in the PR body.
- Reply to Planning: Full functional audit with the PR link when done.
