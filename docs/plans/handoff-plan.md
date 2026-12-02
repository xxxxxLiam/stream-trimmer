# Plan: editor handoff on Mac and Windows, four editors

Status: drafted 2026-11-24 for finding 4 of [approved-audit.md](approved-audit.md). The ICP counts Mac and Windows equally and Premiere Pro, Final Cut Pro, DaVinci Resolve and CapCut equally. Decided by Liam on a card: when an editor can't take a project automatically, Clip and open opens the editor and shows the file in Finder or File Explorer, ready to drag in. This applies to CapCut always, and to Resolve or Premiere if their import route fails. No drop-folder setting. Engine builds it after the restructure. **Nothing here is verified on a real Mac or Windows machine yet** (cloud sessions are Linux, and CLAUDE.md says handoff can't be exercised there). Each "verify" item needs a run on Liam's computers.

## What exists today (electron/editorOpen.cjs, src/components/EditorHandoff.tsx)
- macOS only: every open path returns "macOS only" on other systems.
- Final Cut: Clipr writes an FCPXML and opens it with `open -a`. This works.
- Premiere: no project. The code notes that Premiere can't read FCPXML without a converter, so it only gets the plain file.
- CapCut: launched or revealed, and clips can be copied to a drop folder. Its drafts are never touched.
- Resolve: not present.

## Target, per editor and system

| Editor | Mac | Windows | What it receives |
|---|---|---|---|
| Final Cut Pro | Yes (exists) | Not available: Final Cut is Mac-only, so it's hidden from the menu on Windows | FCPXML: a project named after the clip, inside an event plus a keyword collection named after the source video (flow-handoff correction) |
| Premiere Pro | Yes | Yes | Verify: an FCP7 XML (xmeml) that Premiere imports on both systems, holding a sequence named after the clip in a bin named after the source video. Fallback: open Premiere and show the file |
| DaVinci Resolve | Yes | Yes (also Linux, so partly testable here) | Verify: Resolve imports FCPXML and EDL timelines from its menu. Automatic import through its scripting may need the paid Studio version, so check what the free version allows. Fallback: open Resolve and show the file |
| CapCut | Yes | Yes | No project import (its drafts aren't a public format). Open CapCut and show the file (Liam's card). The drop-folder copy is dropped |

## Finding the editors
- Mac: /Applications and ~/Applications, as now. Add "DaVinci Resolve/DaVinci Resolve.app".
- Windows: the registry "App Paths" entries first, then known folders: Program Files\Adobe\Adobe Premiere Pro <year>\Adobe Premiere Pro.exe (newest year wins), Program Files\Blackmagic Design\DaVinci Resolve\Resolve.exe, and %LOCALAPPDATA%\CapCut\Apps\CapCut.exe. All need verifying.
- Opening: Mac `open -a <app> <file>`. Windows: run the found .exe with the file as its argument, never through a shell string. App names never come from the UI (keep the current APPS allow-list).
- Show the file: Electron's shell.showItemInFolder on both systems (Finder or File Explorer, worded per system).

## Shared rules (from flow-handoff, unchanged)
- One name = file = project title. Grouping is by source video.
- The project shape is vertical 9:16 by default, changeable in one setting. Placing the clip in a vertical project is not reframing: Clipr never crops or moves the picture, so this stays inside the ICP's out-of-scope line.
- Editor not found: say which one, keep the clip (Show in folder), and offer the other installed editors.
- After handoff: an "In editor" status and Open in editor again.

## Order of work
1. Windows foundation: app discovery, opening and showing the file, with the same error wording. Small to medium.
2. Resolve on Mac and Windows: verify the free version's import route first (half a day on a real machine), then build. Medium.
3. Premiere project file: verify that an FCP7 XML import works on both systems, then build. Medium.
4. CapCut on Windows: open and show the file. Small. Remove the old drop-folder setting.
- Tests (pure functions, like editorOpen.test.cjs): Windows discovery picks the newest Premiere; Final Cut is hidden on Windows; a missing editor gives the plain message and keeps the file; the Resolve and Premiere files carry the clip name and the source-video bin.
- Verification runs on Liam's Mac and Windows computers (Remote Control), one checklist per editor, with screenshots.
