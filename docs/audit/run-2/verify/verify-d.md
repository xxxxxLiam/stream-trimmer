# Verify D: Editor handoff (Final Cut), run 2 majors re-run from scratch

Quality-check helper for area D. Build `rebuild/canvas` at `150c05f`, worktree `/home/user/audit-wt/area-D`, stub `/tmp/claude-0/audit/stub-D` (the area helper's stub, whose yt-dlp trims each section with ffmpeg; kept). No product code changed. Everything ran in the packaged-shape app under xvfb, one instance at a time, with new scripts and new look files written for this check. The area helper's scripts were not reused. Not verified in a real Final Cut, and not verified against real YouTube.

"Changed in FETCH_HEAD" means `git diff 150c05f FETCH_HEAD -- <file>` after `git fetch origin rebuild/canvas` (FETCH_HEAD = `de755ce`). No other remote branch has a commit after 150c05f that touches these files.

## Verdicts

| ID | Verdict | Area sev → final | Root cause (150c05f) | Changed in FETCH_HEAD? |
|---|---|---|---|---|
| D2-1 Layouts A/C don't match the preview | **CONFIRMED in part.** The mismatch is real. The extra smart collection is in the approved plan, so that part is a FALSE ALARM. What is wrong is how it is built. | major → **minor** (raise it back to major if the Mac check shows a new "… projects" collection per clip) | `src/renderer/src/shared/utils/fcpxml.ts:733` (`keywordText` turns the comma into a space), `:736` (`projectsFolder` = "<title> projects", comma kept), `:778-782` (the smart collection matches only this document's clip names, `rule="is" scope="names"`). Preview: `src/renderer/src/features/settings/utils/importLayouts.ts:40-42, 45-47` (draws the project inside the keyword collection). | No (both files unchanged) |
| D2-3 History › In editor uses the active campaign's settings | **CONFIRMED** | major → **major** | `src/renderer/src/shared/hooks/useEntryActions.ts:18,26` passes the panel host's active-campaign `editorHandoff`. `src/renderer/src/shared/utils/inEditor.ts:28` uses `host.settings` whatever `entry.campaignId` is (`:30` already picks the clip's campaign for the context). | No (both files unchanged) |
| D2-4 An unreadable old paste blocks the look move forever | **CONFIRMED** | major → **major** (narrow trigger: an upgrade with a leftover bad paste. Silent, and the UI offers no workaround) | `src/renderer/src/shared/utils/fcpLooks.ts:147-152` (any entry that fails `parseLook` returns `migrated:false`, even with `applyLook:false`). `src/renderer/src/features/campaigns/hooks/CampaignContext.tsx:135-142` (so the flag is never written, on any launch). `src/renderer/src/features/handoff/components/EditorHandoff.tsx:118-119` (while unmigrated, only the legacy text is used and `fcpLookId` is ignored). | No (all three unchanged) |
| D2-2 (spot) Flat layout, blank Event → "Clips" | **CONFIRMED** | minor → **minor** | `src/renderer/src/shared/utils/fcpxml.ts:791` (`o.eventName.trim() \|\| "Clips"`; `:819` uses `DEFAULT_EXPORT_EVENT` for A) | No |
| D2-7 (spot) Make this clip: "B01 - …" name, B01 documents overwrite | **CONFIRMED** | minor → **minor** | `src/renderer/src/routes/App.tsx:429` (`afterSaved(nameForLanguage(clip.id, …), clip.label, …)`: the session clip id is the bank id), `src/renderer/src/shared/utils/fcpxml.ts:1078` (document named "<event> <clip id>"), `src/main/features/editor/services/editorOpen.ts:335` (plain `writeFile` overwrites) | App.tsx changed, but only around this code (the serial cut queue; `cutBanked` was renamed `cutBankedNow`). The line is the same at FETCH_HEAD `App.tsx:435`. The other two files are unchanged. |

## Notes

### D2-1: what the plan says, and which side is the source of truth

The layout plan is `docs/briefs/editor-import-layouts.md`. It is in `briefs/`, not `plans/`, and `plans/` has no `editor-import-layouts.md`. `docs/plans/decisions-current/index.md:63` records Liam's approval: "A One Export event (default, keyword collection per source video with each clip's project + raw file)".

**Is the smart collection in the plan?** Yes, as the fallback the brief tells the Engine to use. The brief says: "it isn't certain that Final Cut lets a **project** sit in a keyword collection. If it doesn't, put the projects in the event and add a **smart collection** per source video (matching the video's name, with media type covering both clips and projects) so each video's folder still shows its raw clips and projects together. Write both into the FCPXML." The condition holds: the DTD gives `<project>` no `<keyword>`, as the code comment at `fcpxml.ts:761-763` says. Writing a smart collection is therefore what Liam approved, not an extra. Reporting the smart collection's existence as a defect is a false alarm.

**Preview or XML: which one is the source of truth?** Neither. The approved plan is. The preview draws the plan's intended result: one folder per video holding the project and the raw clip. The XML is the plan's own fallback for something Final Cut can't do. The XML departs from the plan in three ways:
1. The smart collection is not "per source video, matching the video's name". It is named "Podcast #214, the long talk **projects**", and its only rule is `<match-text rule="is" scope="names" value="Podcast Long 2"/>`, the one clip in this document. Since D-5, each clip is its own document, so every import declares a same-named smart collection holding a different single name. Whether Final Cut replaces it, merges it, or adds "… projects 2" is unverified (Mac).
2. The video gets two folders with different spellings: the keyword collection "Podcast #214 the long talk" (comma gone) and the smart collection "Podcast #214, the long talk projects" (comma kept). The comma drop is deliberate: a Final Cut keyword is a comma-separated list, so a comma would split one title into two keywords. It still differs from the title the preview shows.
3. The preview shows neither the second folder nor that the project sits in the event, so Liam picks A from a picture that doesn't match what Final Cut will show.

**Proved in the running app** (`v-d21-layout-vs-preview.cjs`, two clips from "Podcast #214, the long talk" per layout):
- A and C: every document has the keyword collection without the comma, plus the "<title> projects" smart collection matching only its own clip.
- B and D match the preview, apart from the "Raw" keyword below.
- Both A documents are DTD-valid.

**Severity: minor, not major.** Every clip lands in the right library, in the right event, under a folder named after its video. Nothing is lost or misfiled, and the plan expected projects to sit outside the keyword collection. The one open risk, a smart collection per clip in Final Cut, needs Liam's Mac (area report, Mac items 1 and 2). If that check shows duplicates, this goes back to major.

**Fix direction** (for the fixer; this check changes no code):
- Make the preview draw what is written: the keyword collection with the raw clips, and the projects beside it.
- Or name the smart collection exactly like the video's keyword collection and match something stable across imports. The project names don't carry the video's name today, so a per-video match rule needs a stable token in the project name.
- Use one spelling of the title for both folders.

**Also seen (not filed by area D; pre-existing since `5ffaa2b`, before layouts):** every raw clip in every layout carries `<keyword value="Raw"/>` (`fcpxml.ts:893`). Final Cut makes a keyword collection for each keyword applied, so a "Raw" folder should also appear, including in D "no folders". It is in neither the preview nor the plan. Status: likely, minor, check on the Mac.

### D2-3
- Control: In editor on the Nova row while Nova is active rewrites `Nova/Nova event Q3 Town.fcpxml` with Nova Library and event "Nova event", which is correct.
- The bug: open an Acme video and use the same row. The app writes a new `Nova/Acme exports Q3 Town.fcpxml` with `Acme%20Library.fcpbundle`, event "Acme exports" and keyword collection "Q3 town hall" (Acme's layout A). The source is still Nova's `Q3 Town.mp4`. One client's clip lands in another client's library.
- Unit proof: `v-d23-plan-in-editor.test.mts` fails at 150c05f. The expected and actual values are both "/libs/Acme Library.fcpbundle".

### D2-4
- Three launches, each seeded with a saved look "Scale 125" (written fresh by `mklooks.mts`) that Acme points at.
- **Control** (old per-campaign shape, nothing unreadable): migrated, and the project carries `<adjust-transform scale="1.25 1.25"/>`.
- **noLook** (Nova kept a pasted export whose clip has no look, switched off) and **halfPaste** (Nova kept half-pasted text, switched off): `fcpLookMigrated` stays unset, and the Acme form shows "Scale 125 · Found: Scale 125%". The project has **no** `adjust-transform`, and nothing on screen mentions the look.
- The trigger is realistic. The old `LookEditor.tsx` (before `7f5ee6a`) saved `lookXml` on every keystroke whether or not it parsed, so a half-paste or a no-look export could stay in settings.
- `loadCampaigns()` retries on every launch and fails the same way each time, so "forever" holds.
- Unit proof: `v-d24-migrate.test.mts`. The case fails and the control passes.

### D2-2 (spot check)
- Nova with a blank Event and layout D: the preview reads "Export · event".
- The document is named `Export Q3 Town.fcpxml` but declares `<event name="Clips">`. Confirmed.

### D2-7 (spot check)
- Both videos' first imported moments have id B01.
- Export › Make this clip on "Honest Version" (Podcast #214) writes `Acme/Export B01.fcpxml`.
- Make this clip on "Moment 1" (Founder story) then **overwrites** that same file, which now holds raw clip "B01 - Moment 1" and project "Moment 1".
- Both media files exist (`Honest Version.mp4`, `Moment 1.mp4`), but the first clip's document is gone. Confirmed.

## Scripts and proof
Scripts are in `/mnt/project-files/audit/run-2/scripts/verify-D/`. Run them from `/home/user/audit-wt/area-D`, with `.cjs` under `xvfb-run -a --server-args="-screen 0 1440x900x24" node` and `.mts` with `npx tsx`:
- `mklooks.mts` (run first): writes the "Scale 125" and "No look" exports and the parsed look JSON.
- `vlib.cjs`: the shared launcher.
- `v-d21-layout-vs-preview.cjs` (`LAYOUTS="export day video flat"`; also covers D2-2).
- `v-d23-history-in-editor.cjs` and `v-d23-plan-in-editor.test.mts`.
- `v-d24-look-migration.cjs` (`control,noLook,halfPaste`) and `v-d24-migrate.test.mts`.
- `v-d27-make-from-export.cjs`.

Proof is in `/mnt/project-files/audit/run-2/proof/verify-D/`:
- D2-1: `d21-layout-vs-preview.txt`, `d21-preview-acme-export.png`, `d21-export-second-clip.fcpxml`, `d21-day-second-clip.fcpxml`
- D2-2: `d22-preview-nova-flat-says-Export.png`, `d22-nova-flat-event-Clips.fcpxml`
- D2-3: `d23-history-in-editor.txt`, `d23-nova-as-cut.fcpxml`, `d23-nova-resent-nova-active.fcpxml`, `d23-nova-resent-acme-active.fcpxml`, `d23-history-acme-active.png`
- D2-4: `d24-look-migration.txt`, `d24-noLook-form-shows-scale125.png`, `d24-noLook-project-no-look.fcpxml`, `d24-control-project-scale.fcpxml`
- D2-7: `d27-make-from-export.txt`, `d27-first-Export-B01.fcpxml`, `d27-after-overwrite-Export-B01.fcpxml`
- Unit tests (both scripts' output): `unit-tests.txt`
