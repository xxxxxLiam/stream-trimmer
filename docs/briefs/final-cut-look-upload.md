# Brief: Final Cut look, from an uploaded file (Liam, 25 Nov)
Owners: Engine (file reading, verification) and Renderer R3 (campaign form UI). Rules: renderer-rebuild/00-common-rules.md. PRs go into `rebuild/canvas` with [skip release]. Liam's priority: Final Cut working properly comes before Resolve and Premiere.

## What Liam asked
In the Final Cut settings, upload his own template file instead of pasting text: a Final Cut XML export of a project with one clip, carrying his colour correction, zoom (scale) and volume, and no cuts. Every clip Clipr sends to Final Cut then gets that look. Each user's look is their own. Add a short step-by-step guide in the app on how to make the file.

## What exists (main, checked 25 Nov)
The look already works from pasted text: `src/renderer/src/features/handoff/utils/look.ts` (`parseLook`: reads the first `<asset-clip>` on the spine, keeps scale, colour and audio filters, and renames effect refs), `LookEditor.tsx` (textarea plus "Apply my look to every project"), and `shared/utils/fcpxml.ts` (`applyLook`, `lookXml` in `EditorHandoffSettings`, written into each generated project). Keep `parseLook` and the FCPXML writing, and replace the textarea with a file.

## Where it lives
DECIDED (Liam, card, 25 Nov): **per campaign**, in the campaign form's Final Cut fields (shown when Final Cut is ticked), next to library and event. A new campaign starts with the last look used. **Saved looks (Liam, 25 Nov):** every uploaded look is kept in one list of saved looks, so any campaign can pick a look that's already uploaded instead of uploading it again. Store looks once (id, name, text, and the date added; the name is taken from the file name, e.g. "Acme grade"), and each campaign keeps only the id of its look, or none. Migrate today's single `lookXml` into the list as "My look", and point every existing campaign that had `applyLook` on to it, so nobody loses their look.

## Engine
- IPC `pickFinalCutLook()`: a native open dialog that accepts a `.fcpxmld` bundle (read `Info.fcpxml` inside it), a `.fcpxml`, or a `.txt` or `.xml` holding the same text. Also accept a dropped file through the same reader. Cap the size (for example 5 MB), read it as UTF-8, and return the text, or a plain reason.
- Tests with fixture exports: a bundle, a bare .fcpxml, a .txt copy, a file with no clip, a clip with no look, and a non-XML file. Each maps to `parseLook`'s existing plain-word errors.
- Verify the generated project still validates against the bundled DTD (`shared/utils/fixtures/fcpxml-1.10.dtd`) with a look applied, for the export versions Final Cut writes today (1.10 to 1.13). Final Cut itself can't run in the cloud, so say "not verified in Final Cut" and list it for Liam's Mac.

## Renderer (R3, inside the campaign form)
One row "Your look" showing the chosen look's name and what it holds in plain words, from `parseLook().found` (for example "Acme grade · Scale 120%, Colour Board, Loudness"). Clicking it opens a menu (the shared menu component): every saved look, with the current one ticked; "No look"; and "Upload a new look…", which opens the picker and adds the file to the list and to this campaign. With no saved looks yet, the row is a drop zone ("Drop your Final Cut export, or choose a file") with an Ice outlined "Choose file" pill. Each saved look in the menu has a hover ✕ to delete it, which is allowed only when no campaign uses it (otherwise its label on hover says which campaigns do). No separate "Apply my look" toggle: "No look" is off. Errors go under the row in error red as one sentence, with no dialog. A "How to make this file" link opens the steps in place (or on the Help drawer page "Your Final Cut look"):
1. In Final Cut, make a project with one clip. Add your usual colour, zoom and volume to that clip. Don't cut it.
2. Choose File, then Export XML, and save it.
3. Drop the saved file here, or click Choose file.

Delete `LookEditor.tsx` and the paste textarea once replaced. Add the Help answer to help-content-plan's synonym list ("look", "template", "preset", "colour grade", "LUT").
