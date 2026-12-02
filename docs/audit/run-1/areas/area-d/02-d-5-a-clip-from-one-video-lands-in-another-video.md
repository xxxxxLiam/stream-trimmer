### D-5  A clip from one video lands in another video's Final Cut event, and every send re-sends all earlier clips
- **Severity**: major
- **Status**: confirmed for the document content. Final Cut creating duplicate projects on re-import is likely (Mac checklist item 4).
- **Steps**: 1. Final Cut as destination, campaign Acme. 2. In "Podcast #214" clip 1:12:04 to 1:12:10. 3. Open "Founder story, part 2" in Videos and clip 0:01:40 to 0:01:46. 4. Open `Founder story, part 2.fcpxml`.
- **Expected**: grouping by source video (flow-handoff-decisions.md correction); one clip at a time is the core (step 4).
- **Actual**: `Founder story, part 2.fcpxml` has `events=["Founder story, part 2"]` with clips `ACM-podcast214-01` and `ACM-founder2-01`, so the podcast clip is filed under the founder video. The session batch is keyed by campaign and folder, not by video, and the event name comes from whichever video is open. Within one video, the second send's document also re-includes the first clip and project (proof/D/s3-session-doc-two-clips.fcpxml), and each document is opened in Final Cut again. Five clips means five imports, holding 1+2+3+4+5 projects.
- **Proof**: proof/D/s9.txt, proof/D/s9-founder-doc-has-podcast-clip.fcpxml, proof/D/s3-session-doc-two-clips.fcpxml; scripts/D/s9-two-videos.cjs
- **Suspected file**: src/renderer/src/features/handoff/components/EditorHandoff.tsx:264 (`rememberClips` key) and :320-324

### D-6  A look export with a connected clip or title is accepted, then breaks every project Clipr sends
- **Severity**: major (Final Cut refuses a malformed document, so no clip lands; together with D-3 the user is never told)
- **Status**: confirmed (malformed / invalid XML); Final Cut's reaction is unverified
- **Steps**: 1. Run `node scripts/D/make-look-fixtures.cjs /tmp/claude-0/audit/out-D/looks`. 2. Choose `With connected clip.fcpxml` (scale 120% plus a B-roll clip connected on lane 1 with its own volume) as the look. 3. Clip anything to Final Cut. Repeat with `With title.fcpxml`.
- **Expected**: brief: "Verify the generated project still validates against the bundled DTD … with a look applied". A file the reader cannot carry over safely should get a plain-words refusal.
- **Actual**: The reader says OK ("Found: Scale 120%, Volume" / "Scale 120%"). For the connected clip, `parseLook` cuts at the first `</asset-clip>`, which is the nested one. The project ends `<asset-clip ref="r2" lane="1" …><adjust-volume amount="-96dB"/>` with the outer clip never closed (xmllint: "Opening and ending tag mismatch"), and `ref="r2"` now points at the generated document's timeline format. For the title, `<title ref="r6">` is copied without its effect: "IDREF attribute ref references an unknown ID r6". All 32 such documents fail. All 224 documents from ordinary looks are valid.
- **Proof**: proof/D/unit-run.txt (documents 081-096 and 209-224), proof/D/connected-clip-look-malformed.fcpxml, proof/D/title-look-dangling-ref.fcpxml; scripts/D/look-reader-and-fcpxml.mts
- **Suspected file**: src/common/utils/fcpLook.ts:62 (first `</asset-clip>`) and :70-96 (only filter-video/filter-audio refs are renamed or carried)

### D-7  "In editor" on an Export or History row never sends to the editor chosen in the Clip menu
- **Severity**: major
- **Status**: confirmed (Final Cut destination); Premiere, Resolve and CapCut take the same branch (likely)
- **Steps**: 1. Final Cut as destination; clip a moment (the .fcpxml is written). 2. Delete the .fcpxml. 3. History › In editor on that row.
- **Expected**: decisions: rows have "In editor"; flow-handoff step 5: "an 'In editor' tag … plus an Open in editor again button to reopen the project later". The hook's own comment says it sends the clip "to the editor chosen in the Clip menu".
- **Actual**: The .fcpxml is not rewritten and nothing is sent. The click only reveals the file. `useEntryActions` checks the stored campaign settings (`afterCutting` is `"nothing"`, because the destination lives in `clipper.clipDestination`) instead of the Clip-menu destination that `withDestination()` applies for a cut.
- **Proof**: proof/D/s5.txt (line "2 after In editor … rewritten? false"), proof/D/s5-after-in-editor.png; scripts/D/s5-day.cjs
- **Suspected file**: src/renderer/src/shared/hooks/useEntryActions.ts:24

### D-8  Final Cut library, event and look can only be edited for the active campaign
- **Severity**: minor (workaround: switch to that campaign first)
- **Status**: confirmed
- **Steps**: 1. Final Cut destination, Acme active. 2. Settings › Campaigns › Edit Nova.
- **Expected**: decisions-current.md: library and event "live in the campaign's own settings view"; brief: per-campaign look in the campaign form.
- **Actual**: Nova's form has no Final Cut group (`isActive && destination === "finalcut"`). The look picked for a non-active campaign cannot be seen or changed there.
- **Proof**: proof/D/s2.txt ("6 NOVA FORM … (no Final Cut group)"), proof/D/s2-nova-form-no-finalcut.png
- **Suspected file**: src/renderer/src/features/settings/components/SettingsDrawer.tsx:58

### D-9  A new campaign starts with the look of the last campaign in the list, not the last look used
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Seed looks "Acme grade" (Acme) and "Nova grade" (Nova), Final Cut destination. 2. Edit Acme: pick Nova grade, then Acme grade. 3. Add campaign "Zeta".
- **Expected**: brief: "A new campaign starts with the last look used."
- **Actual**: Zeta gets `l-nova`. `lastLookIdUsed` returns the look of the newest campaign that has one, whatever was picked last.
- **Proof**: proof/D/s6.txt; scripts/D/s6-new-campaign.cjs
- **Suspected file**: src/renderer/src/shared/utils/campaigns.ts:175 (and `lastLookIdUsed`, :461)

### D-10  Uploading the same export twice stores it twice ("Acme grade 2")
- **Severity**: minor
- **Status**: confirmed
- **Steps**: Edit Acme › Your look › Upload a new look… › `Acme grade.fcpxmld`, twice.
- **Expected**: brief: "Store looks once"; any campaign picks the already-uploaded look instead of uploading again.
- **Actual**: The list holds "Acme grade" and "Acme grade 2", with identical looks and different ids.
- **Proof**: proof/D/s2.txt ("saved looks after same file twice")
- **Suspected file**: src/renderer/src/shared/utils/fcpLooks.ts:70

### D-11  Premiere discovery prefers "Adobe Premiere Pro CC 2019" over "Adobe Premiere Pro 2025" (Windows and Mac)
- **Severity**: minor
- **Status**: confirmed (unit, fake fs)
- **Steps**: `npx tsx scripts/D/editor-discovery.mts` (installs CC 2019 and 2025 side by side).
- **Expected**: handoff-plan.md: "newest year wins".
- **Actual**: On Windows `…\Adobe Premiere Pro CC 2019\Adobe Premiere Pro.exe` is picked; on Mac `open -a "/Applications/Adobe Premiere Pro CC 2019/…"`. A numeric `localeCompare` sorts the letter "C" after the digit "2". 2024 against 2025 and (Beta) against 2025 are correct.
- **Proof**: proof/D/discovery.txt
- **Suspected file**: src/main/features/editor/services/editorDiscoveryWin.ts:43; src/main/features/editor/services/editorOpen.ts:78

### D-12  `editor:writeFcpxml` and `editor:copyFiles` write anywhere; `editor:pathExists` and `editor:reveal` take any path
- **Severity**: minor (needs a compromised renderer; the file save handlers already confine writes to the allowed roots)
- **Status**: confirmed
- **Steps**: In the running app's renderer: `electronAPI.editor.copyFiles({dirPath:"/tmp/…/outside/exfil", files:["/tmp/…/s7-secret.txt","/etc/hostname"]})`; `writeFcpxml({dirPath:"/tmp/…/outside/autostart", filename:"../../../evil", contents:"<?xml…"})`; `pathExists("/root/.ssh")`; `reveal("/")`.
- **Expected**: CLAUDE.md: IPC handlers do input validation. Writes stay inside the allowed roots (`saveRoots()` / `pathSafety.allowedRoots`), as the `file:*` and `export:save` handlers do.
- **Actual**: Both writes succeed outside every root. The filename traversal is neutralised by basename, but the folder is not checked, and `dirPath/../x` works. `copyFiles` copies any readable file to any folder. `pathExists` answers for any path, `reveal` opens any directory with `shell.openPath` (on a Mac, a `.app` is a directory, so this would launch it: likely). Non-string arguments are all refused cleanly. `openWith` never launches anything outside the four-app allow-list (`__proto__` and `constructor` give a harmless "Opening undefined …"). `fcpLook:read` via the preload accepts only File objects, and the main reader refuses non-strings, non-export extensions and folders.
- **Proof**: proof/D/s7.txt; scripts/D/s7-ipc.cjs
- **Suspected file**: src/main/features/editor/services/editorOpen.ts:323, :353, :385; src/main/ipc/editorHandlers.ts

### D-13  The hover label on a look in use does not say which campaigns use it
- **Severity**: polish
- **Status**: confirmed
- **Steps**: Edit Acme with a look picked › open the look menu › hover Delete on that look.
- **Expected**: brief: "otherwise its label on hover says which campaigns do".
- **Actual**: The title is "A campaign uses this look". Only clicking (aria-disabled, still clickable) shows "Acme uses this look. Pick another look there first."
- **Proof**: proof/D/s2.txt ("delete btn" lines)
- **Suspected file**: src/renderer/src/features/settings/components/FinalCutLook.tsx:131

### D-14  "How to make this file" sends people into Show Package Contents instead of the brief's three steps
- **Severity**: polish
- **Status**: confirmed
- **Steps**: Your look › How to make this file.
- **Expected**: brief, 3 steps ending "3. Drop the saved file here, or click Choose file." The reader does accept the .fcpxmld bundle itself.
- **Actual**: 4 steps. Step 3 is "Right-click the package, choose Show Package Contents, and find Info.fcpxml…" and step 4 "Drop Info.fcpxml here". The Help answer says the same. Each extra step costs time and makes the clipper think. The hidden file input's `accept` omits .fcpxmld and .rtf.
- **Proof**: src text at FinalCutLook.tsx:33-38; proof/D/s2-look-picked.png (row in place)
- **Suspected file**: src/renderer/src/features/settings/components/FinalCutLook.tsx:33

### D-15  Small look-row wording issues
- **Severity**: polish
- **Status**: confirmed
- **Steps / Actual**: (a) After a refused file, cancelling the next pick leaves the old red sentence (proof/D/s2.txt "after cancel alert"). (b) A flipped clip (`scale="-1.2 1.2"`) reads "Found: Your changes" instead of a scale. (c) A UTF-16 file gets "That does not look like a Final Cut XML export", which is wrong but harmless, because Final Cut writes UTF-8. (d) A TextEdit `.rtf` copy is accepted and parsed correctly, but its saved name keeps ".rtf" ("TextEdit copy.rtf") because `lookNameFromFile` strips only fcpxmld, fcpxml, txt and xml.
- **Expected**: one plain, correct sentence; name from the file name (brief).
- **Proof**: proof/D/unit-run.txt, proof/D/s2.txt
- **Suspected file**: src/renderer/src/features/settings/hooks/useFinalCutLook.ts (problem not cleared on cancel); src/common/utils/fcpLook.ts (scale regex); src/renderer/src/shared/utils/fcpLooks.ts (`lookNameFromFile`)

### D-16  Premiere is handed the raw .mp4 as a document, with no Show in folder
- **Severity**: minor
- **Status**: likely (needs a Mac or Windows with Premiere)
- **Steps**: `npx tsx scripts/D/editor-discovery.mts`: Mac runs `open -a "<Premiere>.app" "<clip>.mp4"`, Windows spawns `Adobe Premiere Pro.exe "<clip>.mp4"`. Resolve and CapCut are opened empty with the clip shown in the folder.
- **Expected**: handoff-plan.md: Premiere gets an xmeml project (not built), "Fallback: open Premiere and show the file"; decisions-current.md Handoff: the same rule for Resolve or Premiere if their import fails.
- **Actual**: Premiere has `takesFile` unset, so it gets the .mp4 as an open-document argument and the file is never shown. Whether Premiere imports, ignores or errors on that is unverified.
- **Proof**: proof/D/discovery.txt
- **Suspected file**: src/main/features/editor/services/editorOpen.ts:52

