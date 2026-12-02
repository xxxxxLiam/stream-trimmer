## Unverified (needs a real Mac or Windows machine)

Final Cut, Premiere, Resolve and CapCut were never opened. Everything up to the `open -a` / spawn call was tested as data. Nothing here is verified against real YouTube.

**For Liam's Mac (Final Cut first), about 15 minutes:**
1. Clip menu shows Final Cut Pro. Pick it, set Acme's library with Choose (a real .fcpbundle) and clip one moment. Final Cut should open, import into **that** library, and you should see one project named exactly like the clip file. Note the event name: expected per spec is "Acme", but the build writes the video title (D-1).
2. In Final Cut, check that the project is 1080x1920 at 30 fps, that the clip is not cropped or stretched, that it plays to the end, and that the duration matches the file.
3. (After PR #81 a look with a connected clip or title is read without them.) Upload your real look with Choose file on the `.fcpxmld` Final Cut saved (no Show Package Contents). The row should name it and list what it found. Clip again and check that the project has your scale, Color Board / Color Wheels values and volume, and that loudness and EQ are on the audio. Repeat once with an export from your current Final Cut version (1.11 to 1.13 header) and say which version it was.
4. Clip a second moment from the same video. Does Final Cut now hold two projects, or three (the first one imported again, see D-5)? Does it duplicate the first clip in the event?
5. Clip from a second video. Check which event the new clip and project land in (D-5).
6. Quit Final Cut, rename the library on disk, and clip. You should be told plainly that the library is missing; the build says nothing (D-3).
7. Temporarily rename `/Applications/Final Cut Pro.app` (or test on a machine without it) and clip. You should see "Final Cut Pro is not installed" with Show in folder (D-3).
8. With a look whose clip is mono and a stereo source (or the reverse), check that Final Cut accepts the `audio-channel-source srcCh="1, 2"` carried over from the look.
9. History › In editor on an older clip should reopen it in Final Cut (D-7).
10. Premiere Pro (Mac): pick it in the Clip menu and clip. After PR #81 Premiere opens empty and Finder shows the clip (no .mp4 handed over; D-16). Check that, and which version opens if two are installed (newest year; D-11).
11. DaVinci Resolve and CapCut (Mac): each should open empty, and Finder should show the clip.

**For Windows (when available):** Final Cut is absent from the Clip menu. Premiere (Program Files\Adobe\Adobe Premiere Pro <year>), Resolve (Program Files\Blackmagic Design\DaVinci Resolve\Resolve.exe) and CapCut (%LOCALAPPDATA%\CapCut\Apps\CapCut.exe) should each be found. Check whether CapCut's real exe sits in a versioned subfolder: a versioned-only layout is not found today (proof/D/discovery.txt). File Explorer should show the clip for Resolve and CapCut.

Also unverified: whether Final Cut 1.11 to 1.13 accept a document whose `<fcpxml version>` is copied from the look while its other elements follow 1.10. Only the 1.10 DTD is bundled.

## Passed (proved working)

- FCPXML generation: 224 of 224 documents built from ordinary looks (and the no-look set) are valid against the 1.10 DTD (version normalised), for 25, 29.97, 23.976 and 60 fps, with and without audio, mono and stereo, through both ffprobe and ffmpeg-only probing. frameDuration and size match ffprobe. Asset durations are within one frame of the file and never longer. The vertical 1080x1920 timeline never overruns the asset, and offsets are 0s. Every `src` decodes to the exact absolute path, including spaces, unicode, emoji, `'`, `(`, `#`, `%`, `?` and `&`. The project name equals the clip name in the app (`ACM-podcast214-01`). Em dashes in names become hyphens, as intended.
- In the real app, a single clip and a joined clip (two sections) to Final Cut each write one valid .fcpxml beside the clip. The joined clip's note lists both source ranges in order, and its duration matches ffprobe (10.0 s against 10.02 s).
- The library pick stores the .fcpbundle and writes `<import-options><option key="library location" value="file:///…%20…fcpbundle"/>` (unicode and emoji encoded). A non-.fcpbundle pick is refused in main.
- The look reader accepts the .fcpxmld bundle (Info.fcpxml), bare .fcpxml, .txt, .xml, the TextEdit .rtf copy and a BOM, for versions 1.10 to 1.13. It refuses no-clip, no-look, only-keywords, missing-effect, non-XML, empty, whitespace, >5 MB, binary-renamed, wrong extension, a bundle without Info.fcpxml, non-string arguments, relative paths, missing files and folders, each with its own plain sentence and no dialog. "Found:" text is correct (Scale 135%, Color Board, Color Wheels, Channel EQ, Volume, Loudness). Effect refs are renamed fx1… and carried into resources. Every project in a batch gets the look.
- Saved looks hold id, name (from the file name), the parsed look and the date added. Each campaign keeps only `fcpLookId`. No look clears it. Delete is refused while any campaign uses the look, with a sentence naming the campaigns, and works when no campaign does. Migration from the flat `{applyLook, lookXml}` shape creates "My look" and points every campaign at it.
- The Final Cut group is hidden unless Final Cut is the destination. Final Cut is not offered on Windows or Linux (`offeredEditors`).
- Windows discovery: registry App Paths first (quoted values handled, stale entries skipped), then Program Files with the newest year (2024/2025, Beta). Resolve and CapCut are found at the planned paths, and Final Cut is never found. Windows opens with spawn and no shell. Mac uses `open -a` with an argv array. Resolve and CapCut are opened empty and the file is shown. Missing-editor and open-failure messages name the editor and the saved file (D-3 is that they are not displayed).
