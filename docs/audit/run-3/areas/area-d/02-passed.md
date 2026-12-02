## Passed
- 1,368 timeline documents and 1,024 layout documents all DTD valid with correct size, rate, timing and file URLs.
- Timeline switch: three choices, disabled state without a look, auto-switch on upload, per-campaign, persisted, reload-safe, garbage and older shapes tolerated.
- Look reader: 28 files, each good one read, each bad one refused with its own sentence. Format is read from the first sequence and snapped (1001/24000 gives 23.976).
- Editor IPC limits and In editor across campaigns (D2-3), Make this clip names (D2-7), no overwrites on repeat cuts (D2-9).

## For Liam's Mac (Final Cut Pro, newest first by importance)
Use the `.fcpxml` files this app writes (Clip with Final Cut Pro ticked), a throwaway library, and a 25 fps source video.
1. **Timeline format.** Clip once with Timeline set to each of Vertical 9:16, Same as video, From your look (with a look exported from a 1080x1920 25 fps project). After import, select each project and check Project Properties (Cmd+J): the size and the frame rate must match what the page said. Vertical must be 1080x1920 at 25 fps for a 25 fps video, not 30.
2. **From your look with an older look.** Upload the same look export again. If you saw "From your look" earlier than this version, the project may still be vertical (D3-1); delete the look, upload it again and re-check Cmd+J.
3. **Frame rate trap (D3-2).** If Clipr was used before this version, a 25 fps clip may land in a 30 fps project. Check one clip's Project Properties.
4. **Layout A** (default): after importing 2 clips from the same video, does the event show a folder named for the video holding both clips' projects, or "… projects" collections multiplying with each import? Comma in the video's title: one folder or two?
5. **Layouts B, C, D:** event per video, event per day (September day: "3 Sep 2026"), one flat event with no folders. Is a "Raw" keyword folder created anywhere?
6. **Look on the project clip** (colour, scale, volume): present after import, with the Color Board and Channel EQ effects.
7. **In editor** on a clip of another campaign: it must land in that campaign's library and event, and Final Cut must not ask to choose a library (the app writes the library location).
8. **Premiere Pro and Resolve:** Clip opens the app and shows the saved clip in Finder. **CapCut:** same.
