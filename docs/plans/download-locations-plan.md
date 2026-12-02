# Plan: download locations beside campaigns (Liam, 26 Nov)
Status: READY TO BUILD (26 Nov). Both cards are decided: campaigns make Clipr clips/<Campaign>, and Sound effects saves sound only (M4A).

## What Liam asked
Next to campaigns, a second kind of item that is just a place to save to, for example B-roll or Sound effects. There are presets plus custom names. The user picks any folder, and Clipr makes a branded folder inside it ("Clipr B-roll", "Clipr Sound effects"). Campaigns get the same treatment: picking a campaign's location makes a Clipr folder there for its clips.

## Fit (ICP and decisions)
The ICP clipper also pulls B-roll and sound effects for edits. Today they'd have to make a fake campaign, which shows a daily count and Final Cut fields that make no sense for B-roll. A location item keeps the core flow (paste, pick, Clip) and only changes where the file lands. The "Clipr" prefix brands every folder the app writes.

## The model
- **Two kinds in one list:** Campaign and Location. They show in the campaign chip menu and in the Settings list as two groups, "Campaigns" and then "Locations", each row with its gear at the right (per decisions-current.md, "Campaign menu"). Under them: "New campaign" and "New location".
- **New location:** presets B-roll, Sound effects, Music and Reference, or type a name. Then Folder: choose any folder. Clipr makes `<chosen>/Clipr <Name>` (for example "Clipr B-roll"), and that's where clips go. If that folder already exists, Clipr reuses it. If the user picks a folder whose name already starts with "Clipr ", nothing is nested inside it.
- **A location has only:** Name, Folder, and Sound only (on by default for Sound effects, DECIDED by Liam on a card, 26 Nov; it can be turned on for any location). It has **no** quota, "N of M today", Done for today, schedule, suggested next, Languages, Final Cut library, event, look or layout.
- **Chip:** shows the location's name with no count. The Export bank and History tag clips with the location like a campaign. History's filter lists both kinds.
- **Clip with a location active (Liam, 26 Nov, in words; supersedes the earlier editor line):** there's one destination, the location's folder. Clip always saves there. No editor project is made, whatever the Clip menu has ticked, and nothing has to be changed by hand. While a location is active, the Clip arrow menu shows "Saves to Clipr B-roll" in place of the editor items. The campaign's ticked editor is kept and comes back when you switch to a campaign.
- **Dubs on a location:** no Languages step is forced. A location has its own optional Languages row (Original only by default), and the footer's audio button still appears on videos with dubs, for B-roll with speech.
- **Campaigns (DECIDED, Liam, card, 26 Nov):** picking a campaign's folder makes `<chosen>/Clipr clips/<Campaign>`. The default stays Downloads/Clipr/<Campaign>, which is already branded, so nothing changes for people who never pick a folder.
- **Footer sentence:** "Makes 1 clip to [Clipr B-roll]" (the folder button edits the active item's folder).

## Migration
Existing campaigns keep the exact folder they write to now. No files move and nothing is renamed. The new folder rule applies only when a folder is picked from now on. Changing a folder affects new clips only, and old clips stay where they are (History keeps their real paths).

## Build
- **Engine:** the item kind on the stored campaign record (`kind: "campaign" | "location"`, with `soundOnly`), the branded-folder function (made on first clip, reused if it exists, no double "Clipr", safe names on Mac and Windows), the migration as a no-op that keeps existing paths, and sound-only output (audio M4A through the existing audio selector) for locations with Sound only on. Tests for each rule, with negative controls.
- **Renderer (Settings and campaign menu):** the two groups, the New location form with its presets, the location settings page (Name, Folder, and Sound only), the chip without a count for locations, and the footer.
- **Design:** draw the chip menu and the Settings list with both groups, the New location form, and the location settings page, inside the full layout, on top of the approved menu and Settings rows.

## Add to Final Cut from History (Liam, 26 Nov)
- History and Export rows for location clips get an **"Add to Final Cut"** icon button (label on hover; Mac only, and hidden when Final Cut isn't installed). It also works on several selected rows at once. There's no drag and drop.
- It imports the clip's file **by reference** (the file stays in its Clipr location folder, nothing is copied into the library) into **a library picked every time** (Liam, 26 Nov, in words, which overrides the card answer "chosen once": each batch can be for a separate use). Every "Add to Final Cut" opens the picker for an existing .fcpbundle, starting in the folder of the last one used. No library is remembered as a setting, and there's no Assets library row. What stays constant is the storage location (the Clipr location folder the file lives in), in an event named **"Assets"**, with a **keyword collection per location** ("B-roll", "Sound effects", "Music", or a custom name). No project and no look. Keyword collections are the right tool: Final Cut folders can only hold collections, not clips, so a keyword collection is where the clips actually show. A clip added twice is skipped, because the event already holds it.
- After it's added, the row shows "In Final Cut" in place of the button, for 2 s and then as a quiet state.
- Engine: an FCPXML with `<library location>`, `<event name="Assets">` and `<asset>` plus `<asset-clip>` carrying `<keyword value="<Location>">`, validated against the DTD. Not verified in Final Cut from the cloud, so it's on Liam's Mac list. Resolve and Premiere equivalents come later.
- Design: draw the Clip menu while a location is active, the History row button and its "In Final Cut" state, and the assets library row on the location page, inside the full layout.
