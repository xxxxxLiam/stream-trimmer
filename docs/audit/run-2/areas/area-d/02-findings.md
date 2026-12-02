## Findings

### D2-1  The layout preview does not match what Final Cut is sent for layouts A and C: wrong folder name, an extra "projects" folder, projects not in the video's folder
- **Severity**: major (A is the default layout, and Liam picks a layout from this preview)
- **Status**: confirmed for the document against the preview; how Final Cut shows it is unverified
- **Steps**: 1. Seed Final Cut as the destination (`scripts/D/s1-layouts.cjs`, `LAYOUT=export`). 2. Settings › Campaigns › Edit Acme. The preview reads: Acme Library (library) › Acme exports (event) › **Podcast #214, the long talk** (keyword collection) › project + raw clip. 3. Clip a moment from Podcast #214 and open the .fcpxml. Or run `layout-vs-preview.mts`.
- **Expected**: the editor-import-layouts brief: one folder per source video "holding each clip's raw file and its project"; if a project cannot carry keywords, "add a smart collection per source video (matching the video's name …) so each video's folder still shows its raw clips and projects together". The run brief asks for the document to match the live preview exactly.
- **Actual**: each document has `<keyword-collection name="Podcast #214 the long talk"/>` (the comma is dropped, so it is not the title the preview shows), **plus** a second folder `<smart-collection name="Podcast #214, the long talk projects">` (comma kept). The smart collection matches `<match-text rule="is" scope="names" value="Podcast Long"/>`, which is only **this document's one project**. So Final Cut gets two folders per video, neither one named as the preview says, and the project is not in the video's folder. Because every clip is its own document, each import declares a same-named smart collection matching just one project. Whether Final Cut then replaces it (earlier projects drop out of the folder) or duplicates it is unverified (Mac item 3). The same happens for layout C inside each day event. Layouts B and D match. 40 of 40 A and C documents differ from the preview (`layouts-check-export.txt`, `layouts-check-day.txt`).
- **Proof**: proof/D/layout-vs-preview.txt, proof/D/layouts-check-export.txt, proof/D/layouts-check-day.txt, proof/D/layout-export-founder-joined.fcpxml, proof/D/preview-export-acme.png; scripts/D/layout-vs-preview.mts, scripts/D/s1-layouts.cjs, scripts/D/check-docs.py
- **Suspected file**: src/renderer/src/shared/utils/fcpxml.ts:733 (`keywordText` drops commas), :736 and :776-782 (separate "<video> projects" smart collection matching only this document's project names); src/renderer/src/features/settings/utils/importLayouts.ts:44-52 (the preview shows one folder holding both)

### D2-2  Layout D with a blank Event writes an event called "Clips", while the preview and the spec say "Export"
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Nova, Event field blank, Layout "One event, no folders". 2. The preview shows "Export (event)". 3. Clip a moment and open the .fcpxml.
- **Expected**: decisions-current.md: "Event (defaults to "Export" under layout A/D)". The preview says Export.
- **Actual**: `<event name="Clips">` in all 8 Nova flat documents, while the file is named "Export Q3 Town.fcpxml". In Final Cut the clips land in a "Clips" event that the preview never showed.
- **Proof**: proof/D/layouts-check-flat.txt, proof/D/layout-flat-nova-blank-event.fcpxml, proof/D/preview-flat-nova-says-Export.png
- **Suspected file**: src/renderer/src/shared/utils/fcpxml.ts:791 (`o.eventName.trim() || "Clips"`)

### D2-3  "In editor" on another campaign's clip sends it into the active campaign's Final Cut library, event and layout
- **Severity**: major (one client's clip lands silently in another client's library)
- **Status**: confirmed
- **Steps**: 1. Final Cut destination. Acme: library "Acme Library", Event "Acme exports", layout A, a look. Nova: library "Nova Library", Event "Nova event", layout D. 2. Clip in Podcast #214 (Acme), then in Q3 town hall (Nova). The Nova document is correct: Nova Library, event "Nova event". 3. Open Podcast #214 (Acme becomes active). 4. History › In editor on the Q3 Town row.
- **Expected**: a clip is sent with its own campaign's settings. EditorHandoff's own rule: "a clip cut for one campaign must never appear in another campaign's document". decisions-current.md: library and event are per campaign.
- **Actual**: the re-sent document is `Nova/Acme exports Q3 Town.fcpxml` with `library location=…/Acme%20Library.fcpbundle`, `<event name="Acme exports">` and a keyword collection (Acme's layout A, not Nova's flat). Only the look follows the clip's campaign.
- **Proof**: proof/D/s3-history-ipc.txt, proof/D/in-editor-nova-resent-with-acme-settings.fcpxml, proof/D/nova-as-cut.fcpxml, proof/D/s3-history.png; scripts/D/s3-history-ipc.cjs
- **Suspected file**: src/renderer/src/shared/hooks/useEntryActions.ts:26 (passes the panel host's active-campaign `editorHandoff`); src/renderer/src/shared/utils/inEditor.ts:28 (`host.settings` used whatever `entry.campaignId` is)

### D2-4  An old pasted look that no longer reads blocks the look move for good, and then every uploaded look is ignored
- **Severity**: major (the look the form shows is silently not applied to any clip; narrow trigger: upgrading users only)
- **Status**: confirmed
- **Steps**: 1. Seed the old per-campaign shape where one campaign kept a pasted export that the reader refuses, switched off: `clipper.editorHandoff = {acme:{applyLook:false,lookXml:""}, nova:{applyLook:false, lookXml:<an export whose clip has no look>}}`. 2. Launch, Settings › Edit Acme › upload a look ("Scale only", 120%), or seed it as `fcpLooks` with Acme pointing at it (`s4-migration.cjs c`). 3. Clip a moment to Final Cut.
- **Expected**: brief: "so nobody loses their look". A look picked in the new form is applied.
- **Actual**: `fcpLookMigrated` stays unset on every launch. The form shows "Scale only · Found: Scale 120%", but the project has no `adjust-transform`. While the move has not happened, the sender reads only the old per-campaign `applyLook`/`lookXml` and never the saved looks. One unreadable leftover, even a switched-off one, therefore disables looks for every campaign permanently, and nothing says so.
- **Proof**: proof/D/s4-migration.txt (r2-s4c-stuck), proof/D/s4c-form-shows-scale-only.png, proof/D/s4c-stuck-no-look.fcpxml; scripts/D/s4-migration.cjs
- **Suspected file**: src/renderer/src/shared/utils/fcpLooks.ts:151 (any unreadable entry returns `migrated:false`, even when `applyLook` is false); src/renderer/src/features/handoff/components/EditorHandoff.tsx:118 (falls back to the legacy text and ignores `fcpLookId` until migrated)

### D2-5  A campaign that never had its own Final Cut settings changes layout whenever another campaign picks one
- **Severity**: minor (silent; workaround: pick a layout in each campaign once)
- **Status**: confirmed
- **Steps**: 1. Final Cut destination, no `clipper.editorHandoff` entries (every campaign from before layouts, or a new one). 2. Edit Acme › Layout › Event per day. 3. Add campaign Zeta: it shows "Event per day" (correct, copies the last layout). 4. Edit Acme › Layout › One event, no folders. 5. Edit Zeta.
- **Expected**: the brief says "A new campaign copies the last layout used". The copy is made once, and the campaign keeps it.
- **Actual**: Zeta now shows "One event, no folders". Nothing was ever stored for it, so its layout follows `fcpLastLayout` live. Nova (never edited) follows too, so its next clips land in a different structure in its client's library.
- **Proof**: proof/D/s6-new-campaign.txt (line 4), proof/D/s6-zeta-layout-followed-acme.png; scripts/D/s6-new-campaign.cjs
- **Suspected file**: src/renderer/src/routes/App.tsx:93 (`editorSettingsOf` reads `loadLastLayout()` on every render for an absent entry instead of writing it on create)

### D2-6  "In editor" re-sends a clip as "Podcast Long - Podcast Long.mp4", with a project "Podcast Long Podcast Long.mp4"
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Final Cut destination; clip a moment (document: clip and project "Podcast Long"). 2. History › In editor on that row.
- **Expected**: handoff-plan.md: "One name = file = project title."
- **Actual**: the re-sent document has `<asset name="Podcast Long - Podcast Long.mp4">` and `<project name="Podcast Long Podcast Long.mp4">`. The row's file label is passed as the clip label, and the id - label pattern doubles it. The same document file is overwritten.
- **Proof**: proof/D/s3b-library-in-editor.txt, proof/D/in-editor-resent-names.fcpxml; scripts/D/s3b-library-inEditor.cjs
- **Suspected file**: src/renderer/src/shared/utils/inEditor.ts:37 (`label: entry.label`)

### D2-7  "Make this clip" from Export names the Final Cut clip after the bank id, and moments with the same id in two videos overwrite each other's document
- **Severity**: minor (the earlier document was already sent when Final Cut opened; it is lost when the send failed and the user relies on "The file is saved at …")
- **Status**: confirmed
- **Steps**: 1. Final Cut destination. Moments imported into two videos of one campaign get ids B01, B02 … per video (`bank.ts nextBankId`). 2. Export › Make this clip on Podcast #214's B01 "Honest Version". 3. Open Founder story, part 2 › Make this clip on its B01 "Moment 1".
- **Expected**: "One name = file = project title". One clip per document, never overwriting another clip's document.
- **Actual**: the files are "Honest Version.mp4" and "Moment 1.mp4", but the raw clip in Final Cut is "B01 - Honest Version", and both clips write `Export B01.fcpxml`. The second overwrites the first ("OVERWRITTEN: Export B01.fcpxml").
- **Proof**: proof/D/s8-make-from-export-overwrite.txt, proof/D/s8-make-from-export-names.txt; scripts/D/s8-make-from-export.cjs (`APP_IDS=1`)
- **Suspected file**: src/renderer/src/routes/App.tsx:429 (session id = bank id, label = bank label); src/renderer/src/shared/utils/fcpxml.ts:1078 (document named by clip id); src/main/features/editor/services/editorOpen.ts:335 (writeFile overwrites)

### D2-8  "In editor" from History gives no answer in History
- **Severity**: minor
- **Status**: confirmed (Linux message; on a Mac the "not installed" and "would not open" answers take the same route: likely)
- **Steps**: Final Cut destination; History › In editor on a clip.
- **Expected**: flow-handoff-decisions step 3: say plainly when the editor can't take it (D-3).
- **Actual**: History shows nothing. The answer ("Editor handoff works on Mac and Windows only. The file is saved at …") appears only on the Export tab.
- **Proof**: proof/D/s3b-history-no-answer.png, proof/D/s3b-export-shows-answer.png
- **Suspected file**: src/renderer/src/features/clips/hooks/useHandoffNotice.ts (the outcome is read only by Export)

### D2-9  Same clip name in a later session overwrites the earlier .fcpxml and breaks name = file = project
- **Severity**: minor (needs the earlier clip to be gone from History: History cap of 200, Clear, or a restored settings file)
- **Status**: confirmed (with a relaunch whose History is empty)
- **Steps**: 1. Clip "Podcast Long" (Acme, layout A). 2. Relaunch with History not holding that clip (`NO_HISTORY=1 DAY=1` in s1-layouts.cjs). 3. Clip again in Podcast #214.
- **Expected**: one name = file = project, and never overwrite.
- **Actual**: the engine saves "Podcast Long 3.mp4" (no overwrite), but the clip and project are named "Podcast Long", and `Acme exports Podcast Long.fcpxml` from the earlier clip is overwritten to point at "Podcast Long 3.mp4".
- **Proof**: proof/D/name-collision.txt, proof/D/name-collision-overwritten.fcpxml, proof/D/name-collision-fcpxml-overwritten.png
- **Suspected file**: src/renderer/src/routes/App.tsx (name `taken` comes from History only); src/main/features/editor/services/editorOpen.ts:335

### D2-10  Preview details: example names, library and month differ from what is sent
- **Severity**: polish
- **Status**: confirmed
- **Steps / Actual**: (a) The preview's project and raw clip read "ACM-9xK2mQ-01", the old id pattern, while real clips are named "Podcast Long". (b) With no library chosen, the preview says "Downloads/Clipr (library)", which is the clips folder. (c) In September the per-day preview reads "3 Sept 2026" (renderer `Intl en-GB`), while the event is "3 Sep 2026". (d) Nova's preview uses the open video's title even when that video is Acme's. (e) The Layout list is `role=listbox`, but arrow keys do not move into it, and Escape closes the whole Settings drawer.
- **Expected**: the brief: a live tree preview "that uses the campaign's real names".
- **Proof**: proof/D/layouts-check-*.txt ("preview project name"), proof/D/s2-look-ui.txt ("6 NOVA FORM"), proof/D/layout-vs-preview.txt (September), proof/D/s7-layout-keys.txt
- **Suspected file**: src/renderer/src/features/settings/hooks/useFinalCutLayout.ts:17, :42; src/renderer/src/features/settings/components/SettingsDrawer.tsx:55; src/renderer/src/features/settings/components/FinalCutLayout.tsx

