# Area D: Editor handoff (Final Cut first), audit run 1

Helper D, branch `rebuild/canvas` at `49c9a21`, worktree `/home/user/audit-wt/area-D`. No product code changed.

## Scope covered

Inventory section 3.D, in the order of Liam's priority:

1. **Final Cut**: library (.fcpbundle pick) and event per campaign; shown only while Final Cut Pro is the Clip destination; event defaulting to the campaign name; keyword collection per source video; the generated FCPXML for single and joined clips (DTD validity, frame rate, size and duration against ffprobe, file URLs with spaces, unicode, emoji, `#`, `%`, `&`, `?` and apostrophes, project name equal to clip name, the library import option).
2. **The look upload** (brief `final-cut-look-upload.md`): picker and file-input routes; .fcpxmld bundle, bare .fcpxml, .txt, .xml and .rtf copies; no clip, no look, non-XML, empty, whitespace, >5 MB, binary renamed to .fcpxml, UTF-16, BOM, wrong extension, bundle with no Info.fcpxml; FCPXML 1.10 to 1.13 exports I built myself (scale/position transform, Color Board, Color Wheels with effect refs, Channel EQ audio filter, volume, loudness inside audio-channel-source, conform-rate, keywords, notes, metadata), plus a title and a connected clip anchored on the look clip. Also: the "Your look" row text, the saved looks list, No look, the delete rule and its hover label, a new campaign starting with the last look used, migration of the old pasted `lookXml` (both the flat shape the brief describes and the per-campaign shape the old app actually stored), the look landing in every generated project and validating, error sentences, and the "How to make this file" steps.
3. **Premiere Pro, DaVinci Resolve, CapCut**: what the app does on Linux when chosen; Windows discovery (`editorDiscoveryWin.ts`) and macOS / Windows open logic run as data with fake fs, registry, exec and spawn.
4. **IPC hardening** for `editor:*` and `fcpLook:*`, called from the renderer of the real app.

## How I ran it

- Real packaged-shape app under xvfb through `audit/harness/app.cjs`, with the stub yt-dlp root `/tmp/claude-0/audit/stub-D` linked into this worktree's `node_modules/electron/dist/resources/bin`, real ffmpeg/ffprobe, the `Workspace` + `Preview` fixtures and `fakeYT.js`. Clips were cut with I, O and Ctrl+Enter, and joined clips with `+ section`. The native open dialogs were replaced in main through `electronApp.evaluate(({dialog}) => dialog.showOpenDialog = ...)`, so the real IPC handlers and readers ran. One app at a time.
- Pure layer through `npx tsx`: the real `readFcpLookFile` (main) on 27 fixture files and 10 bad arguments. The real `buildSessionFcpxml` on 4 real encodes (25, 29.97, 23.976 vertical with no audio, 60 fps; names with emoji, CJK, `'`, `(`, `#`, `%`, `?`) in a folder named `Clips folder ünï 😀 #1 & 50%`, through both the ffprobe path and the ffmpeg-only fallback path (the app does not bundle ffprobe), single and joined, with no look and with each accepted look. That gives 256 documents. Every one was checked against ffprobe (frameDuration, size, asset duration within a frame and never longer than the file, sequence never longer than the asset) and against disk (the decoded `src` equals the real path and exists), then validated with `xmllint --dtdvalid` against `src/renderer/src/shared/utils/fixtures/fcpxml-1.10.dtd`.
- About DTD validity: that DTD declares `version CDATA #FIXED "1.10"`. A document carrying a 1.11 to 1.13 look is written with the look's version, so it fails that one attribute by construction. I validated each document twice, once as written and once with only the version attribute set to 1.10. The second result is the one that means anything.
- Scripts are in `/mnt/project-files/audit/run-1/scripts/D/`. Run each from the worktree. `lib.cjs` is the shared launcher, and `make-look-fixtures.cjs <dir>` builds the look fixtures into `/tmp/claude-0/audit/out-D/looks`. Before `look-reader-and-fcpxml.mts`, encode the media as described in its header (the ffmpeg commands are recorded in `proof/D/unit-run.txt`). `parse-look.mts` produces the look JSON that s3, s5 and s6 seed. Captured outputs and the cited files are in `/mnt/project-files/audit/run-1/proof/D/`.

## User stories

| # | Story | Steps | Result | Findings |
|---|---|---|---|---|
| 1 | Maya picks Final Cut for Acme, sets the library and an event "Acme exports", and clips a moment | Settings › Campaigns › Edit Acme; Choose library; type Event; I/O; Ctrl+Enter | .fcpxml written beside the clip, valid against the DTD, library import option correct. **Event field started blank, the typed event is ignored, the event is named after the video, and there is no keyword collection** | D-1 |
| 2 | Maya uploads her grade as the .fcpxmld bundle Final Cut saves | Choose file › `Acme grade.fcpxmld` | Pass: row shows "Acme grade", "Found: Scale 135%, Color Board, Color Wheels, Channel EQ, Volume, Loudness" | — |
| 3 | She drops the wrong files first: a shopping list, an empty file, a 5 MB file, an .mp4 renamed .fcpxml, an export with no clip, a clip with no look, a .mov, an empty bundle | picker, one by one | Pass: one plain sentence in red under the row each time, no dialog. Polish: the sentence stays after she cancels the next pick | D-15 |
| 4 | Every clip she sends gets her look | look on Acme; clip; clip again | Pass: the look's scale, colour and audio filters with renamed effect refs land in every project; valid against the DTD (version normalised) for 1.10, 1.11, 1.12 and 1.13 exports | — |
| 5 | Her look export has a logo or title on it | upload `With connected clip.fcpxml` / `With title.fcpxml`; clip | **Reader accepts it; every generated project is malformed XML, or references a missing id** | D-6 |
| 6 | Final Cut is not there or will not open (here: Linux, so it cannot open) | clip with Final Cut as destination | **Only "Clip saved" shows; the editor error ("works on a Mac or Windows only", or "not installed" on a Mac) is never shown, with no Show in folder and no switch to another editor** | D-3 |
| 7 | Two podcasts for Acme in one sitting | clip video A, open video B, clip | **B's file holds A's clip too, filed under B's event; each send re-sends every earlier clip** | D-5 |
| 8 | Next morning: Liam updates Clipr with yesterday's pasted look per campaign | seed `clipper.editorHandoff = {acme:{applyLook:true, lookXml}}`; launch | **Look gone: no "My look", Acme on the drop zone, generated project has no look; migration marked done** (the flat shape from the brief migrates fine) | D-4 |
| 9 | Re-send a clip from History to Final Cut | History › In editor (Final Cut destination, .fcpxml deleted first) | **Only reveals the file; nothing is written or sent** | D-7 |
| 10 | Maya sets up the second client (Nova) | Settings › Campaigns › Edit Nova | **No Final Cut fields unless Nova is the active campaign** | D-8 |
| 11 | A third client, Zeta, should start with the look she just used | Acme picks Nova grade, then Acme grade; Add campaign Zeta | **Zeta gets Nova grade (last campaign in the list), not Acme grade** | D-9 |
| 12 | She uploads the same export twice by mistake | Upload a new look… twice | Saved as "Acme grade" and "Acme grade 2" | D-10 |
| 13 | Tidies her looks | Delete on a used look; Delete on an unused look | Pass for the rule (used: refused with "Acme uses this look. Pick another look there first."; unused: removed). Polish: the hover label does not name the campaigns | D-13 |
| 14 | Clipper on Premiere, Resolve or CapCut (Linux here) | Clip menu › each; clip | Clip saved; bridge answers "works on a Mac or Windows only"; nothing shown and no Show in folder | D-3 |
| 15 | Joined clip (two sections) into Final Cut | I/O, + section, I/O, Ctrl+Enter | Pass: one asset and one project, note lists both source ranges in order, duration matches ffprobe, valid | — |

## Findings

### D-1  Final Cut event and grouping ignore the campaign's Event field, and no keyword collection is made per source video
- **Severity**: major
- **Status**: confirmed
- **Steps**: 1. Seed the Workspace fixture with `clipper.clipDestination: "finalcut"` (Final Cut is only offered on a Mac). 2. Settings › Campaigns › Edit Acme: the Event field is empty. 3. Type "Acme exports" in Event. 4. Mark 1:12:04 to 1:12:20 and press Ctrl+Enter. 5. Open `<clips folder>/Acme/Podcast #214, the long talk.fcpxml`.
- **Expected**: decisions-current.md "Final Cut library and event are per campaign … Event (defaults to the campaign name) … Each source video gets a keyword collection inside the event"; flow-handoff-decisions.md correction: "One export event … inside it a keyword collection … named after the actual source video". The form itself says "Each video gets its own keyword collection inside the event."
- **Actual**: The Event field starts blank, not "Acme". The typed event is saved (`editorHandoff.acme.mediaEvent = "Acme exports"`) but never used. The document has one `<event name="Podcast #214, the long talk">` (the source title) holding both the clip and the project. The only keyword is `value="Raw"`, and there is no keyword collection named after the video. So in Final Cut every video becomes its own event, and the event the user typed never appears.
- **Proof**: proof/D/s3.txt (seeded mediaEvent "Acme exports", generated event is the source title), proof/D/s1.txt, proof/D/s2.txt ("event input value: \"\""), proof/D/s2-acme-form-event-blank.png; scripts/D/s3-look-in-project.cjs, scripts/D/s2-look-ui.cjs
- **Suspected file**: src/renderer/src/features/handoff/components/EditorHandoff.tsx:100, :160 and :320 (`resolveEventName({ from: "source" … })`, mediaEvent never read); src/renderer/src/shared/utils/fcpxml.ts:713 (only a "Raw" keyword); src/renderer/src/features/settings/components/SettingsDrawer.tsx:61 (no campaign-name default)

### D-2  (merged into D-1)

### D-3  Every editor handoff failure is silent: only "Clip saved" shows
- **Severity**: major
- **Status**: confirmed (on Linux; on a Mac the same unrendered path carries "Final Cut Pro is not installed …", "would not open", "There is no library at …" and probe errors: likely)
- **Steps**: 1. Seed with `clipper.clipDestination: "finalcut"`, or pick Premiere Pro, DaVinci Resolve or CapCut in the Clip arrow menu. 2. Mark a range and press Ctrl+Enter. 3. Look at the screen. 4. In devtools, `await window.electronAPI.editor.openWith({app:"finalcut", file:<the .fcpxml>})`.
- **Expected**: flow-handoff-decisions.md step 3: "Say plainly which editor was not found and keep the clip (Show in folder), plus a small choice to switch to another installed editor and retry". decisions-current.md Handoff: an editor that can't take a project is opened and the file is shown in Finder or File Explorer.
- **Actual**: The toast says only "Clip saved / Downloaded at 360p." The bridge returns `{"ok":false,"error":"Opening Final Cut Pro from here works on a Mac or Windows only. The file is saved at …"}`, and Premiere, Resolve and CapCut return the same, but nothing renders it. `runAfterCutting` publishes the outcome to `subscribeAfterCutting`, whose only subscriber is the `EditorHandoff` panel, and that panel is not mounted anywhere. The same silence covers a missing or mistyped library (no .fcpxml is written at all), a clip ffprobe/ffmpeg cannot read, and "not installed" on a Mac. There is no Show in folder and no switch-editor choice.
- **Proof**: proof/D/s3-after-clips-no-message.png, proof/D/s3.txt (last two lines), proof/D/s5-premiere-no-message.png, proof/D/s5.txt; scripts/D/s3-look-in-project.cjs, scripts/D/s5-day.cjs
- **Suspected file**: src/renderer/src/features/handoff/components/EditorHandoff.tsx:247 and :294 (`publishAuto`; `EditorHandoff` has no `<EditorHandoff` mount in src/renderer)

### D-4  Upgrading loses the pasted look: migration reads the wrong shape of `clipper.editorHandoff`
- **Severity**: major (the user's look silently stops being applied; its text is still in settings.json, but the app marks the move done and never reads it again)
- **Status**: confirmed
- **Steps**: 1. Seed `clipper.editorHandoff = {"acme": {"applyLook": true, "lookXml": <a valid 1.11 export>}}`. This is the per-campaign shape the old app wrote (`App.tsx useEditorSettings`, commit 99b4989). 2. Seed `clipper.clipDestination: "finalcut"`. 3. Launch. 4. Settings › Edit Acme. 5. Clip a moment.
- **Expected**: brief: "Migrate today's single `lookXml` into the list as 'My look', and point every existing campaign that had `applyLook` on to it, so nobody loses their look."
- **Actual**: `fcpLookMigrated=true`, `fcpLooks=[]`, Acme has no `fcpLookId`. The look row is the empty drop zone, and the generated project has no adjust-transform and no Color Board. With the flat shape `{applyLook, lookXml}` (the shape the brief describes) migration works and points both campaigns at "My look". The loader reads `legacy.lookXml` at the top level only, so per-campaign entries are skipped and the migration is still marked done.
- **Proof**: proof/D/s4.txt, proof/D/s4b-migrated-look-lost.png, proof/D/s4b-no-look.fcpxml; scripts/D/s4-migration.cjs
- **Suspected file**: src/renderer/src/features/campaigns/hooks/CampaignContext.tsx:133

