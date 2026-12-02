# Brief: editor import layouts, chosen as templates (Liam, 25 Nov)
Owners: Engine (writing each layout), Renderer R3 "Start, Settings and Help" (the picker in the campaign form), Design (the preview). Rules: renderer-rebuild/00-common-rules.md, and PRs go into `rebuild/canvas` with [skip release]. Final Cut comes first (Liam's priority). Related fix: the functional audit found the campaign's Event is ignored today and clips can land in another video's event. Fix that in the same Engine work, with a test that fails without the fix.

## What Liam asked
Stop making a new event for every video by default. Let each person choose how clips are laid out when they reach the editor, from a few templates, with a small visual preview of the result. Final Cut first, then the closest equivalent for Resolve and Premiere. CapCut only if it's really possible.

## Where it lives
In each campaign's settings, beside the Final Cut library, event and look, as a "Layout" row. A new campaign copies the last layout used, the same way looks work. The default is A.

## Final Cut templates
| Template | Structure inside the campaign's library |
|---|---|
| **A. One Export event (default)** | Event **"Export"** (the campaign's Event field names it; "Export" if blank). One **keyword collection per source video**, named after the video, holding each clip's raw file and its project. |
| **B. Event per video** | One event per source video, named after it, holding each clip's project and raw file. (This was the old behaviour.) |
| **C. Event per day** | One event per day, for example "25 Nov 2026", with a keyword collection per source video inside it. This suits a daily quota. |
| **D. One event, no folders** | Everything in the campaign's event, in a flat list. |

Engine checks before building A and C: keyword collections in FCPXML come from `<keyword>` on clips, and it isn't certain that Final Cut lets a **project** sit in a keyword collection. If it doesn't, put the projects in the event and add a **smart collection** per source video (matching the video's name, with media type covering both clips and projects) so each video's folder still shows its raw clips and projects together. Write both into the FCPXML, test them against the bundled DTD, and list "check on Liam's Mac" for how they open in Final Cut. Not verified in Final Cut from the cloud.

## Resolve and Premiere (closest match; take the import method from handoff-plan.md)
- Resolve: A is a bin "Export" with a sub-bin per source video, each holding the clip and its timeline. B is a bin per source video. C is a bin per day with sub-bins per video. D is one bin. Bins need the scripting API or an import format Resolve reads with bins (check what the free version supports). If bins can't be made, offer only D and say so in the picker.
- Premiere: the same structure with bins, written into the Premiere import (FCP7 XML `xmeml` supports bins, or the planned project file). Not verifiable in the cloud.
- CapCut: there's no supported way to give it a structure. Don't show a Layout row for CapCut. It keeps the decided fallback: open CapCut and show the file.
- Show the picker only for editors that can honour it, and only the templates each one supports.

## Picker and preview (R3 builds, Design draws first)
A "Layout" row showing the current template's name. It opens a short list of the templates, each with a one-line description. Beside or under the list is a small live tree preview that uses the campaign's real names. For example, for A:
```
Acme (library)
└ Export (event)
  ├ Podcast #214, the long talk
  │  ├ Honest Version (project)
  │  └ Honest Version.mp4
  └ Morning routine
     └ …
```
The preview uses the editor's own words (event, keyword collection, project for Final Cut; bin and timeline for Resolve; bin and sequence for Premiere) with Bootstrap icons, Foundation tokens and no scrollbar. Design: draw the row, the list and the preview inside the full campaign form (with the element being decided highlighted), building on what's already approved for the campaign form and not re-asking it. Until the drawing lands, R3 builds it with the shared menu and row components and swaps it in afterwards.
