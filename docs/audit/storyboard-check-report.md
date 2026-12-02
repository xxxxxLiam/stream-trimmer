# Storyboard check for the timeline filmstrip (Engine brief 1, item 4)

Status: researched from yt-dlp 2026.11.23 source; **not verified against real YouTube** (unreachable from cloud sessions). Numbers marked "typical" need one check on Liam's machine.

## Answer
Yes. The filmstrip needs no video download. yt-dlp already puts storyboard levels into the `formats` list of the info Clipr fetches (`/api/info` is `dumpSingleJson`), tagged `format_note: "storyboard"`, `ext: mhtml`, ids `sb0`, `sb1`, ... (`extractor/youtube/_video.py`, `_extract_storyboard`).

## What each level gives
- `width` x `height`: one frame's size in pixels.
- `columns` x `rows`: frames per sprite sheet.
- `fps`: frames per second of video, so the gap between frames is 1 / fps seconds.
- `fragments`: one `{url, duration}` per sprite sheet, a plain JPG on i.ytimg.com. A sheet covers `columns x rows / fps` seconds.
- Frame at time t: index = floor(t x fps), sheet = index / (columns x rows), then column and row inside it. Implemented and tested as `frameAt`.

## Size, spacing, cost
- Frame size (typical): levels run from about 48x27 up to about 160x90 (sometimes 320x180). A 160x90 frame is already sharp enough for a 44 px-tall strip at 2x.
- Spacing (typical): coarse levels are one frame every several seconds, finer levels every 1 to 2 s on shorter videos. Always read it from `fps`, never assume.
- Worked example (fixture, not real data): a 2 h video at a 5x5 sheet of 160x90 frames every 2 s is 3,600 frames in 144 sheets, each sheet 800x450 px. The whole video costs 144 small image requests; a zoomed view needs only the few sheets for the visible range.
- No yt-dlp run and no video bytes: zero extra cost beyond the info call Clipr already makes. The info response grows by one URL per sheet per level (about 150 URLs per level on a 2 h video).
- Sheet bytes: typical JPG sheets are small (tens of KB each); not measured here.

## Limits and fallback
- Live streams and some uploads have no storyboard (`storyboardsOf` returns `[]`). Fallback is the single `thumbnail`, or no filmstrip.
- The URLs carry a signature (`sigh`) and expire, so fetch sheets on demand and refetch info if one fails.
- Seeking accuracy is as coarse as the level's spacing; fine for a filmstrip, not for in/out points.

## What shipped
`src/main/features/engine/utils/storyboards.ts` (+ test): `storyboardsOf`, `pickLevel`, `frameAt`, `levelCost`. `/api/info` now returns `storyboards` (levels with sheets). Renderer picks a level by zoom and draws cells with CSS background-position; that part is not built.
