# Transcript when zoomed out + captions into Final Cut (Planning, 29 Nov 2026)

Asked by Liam, 29 Nov 05:03 UTC. Two asks. (The pinned download card is a separate Renderer bug fix.)

## Status
- Zoomed-out transcript lane: 3 options drawn, design/options/transcript-lane-zoomed-out.png. Recommended B. **Waiting on Liam's card.**
- Captions into Final Cut: format and word rule on cards. **Waiting on Liam.** Settings design comes after the format pick.
- ICP note: docs/plans/icp.md lists captions as out of scope and flow-handoff-ideas.md says "captions inside the project: Never". Liam asked for it himself, so this is his call; log the change in icp.md once he picks: Clipr still never edits or styles, it only hands Final Cut the words already timed, in Liam's own caption style.

## What Liam's sample project shows (Info.fcpxml, 20 MB, FCPXML 1.15, 60 projects)
- No native Final Cut captions at all (0 `<caption>` elements). His subtitles are **titles from his own Motion caption templates**, connected above the clip:
  - "Glow Caption" (2,098 titles, the main one), plus "Abu Lahya 101 Subtitles" (80), "Emphasis Caption" (22), "Emphasis Caption 2" (7).
  - Role `subtitles.subtitles-1` (1,754) or `subtitles.en-ZA` (344): so a "subtitles" role, set on each title.
  - Projects are vertical 1080x1920 at 30 fps; the clip is a ref-clip in the spine, captions on lanes 1 to 4.
- How he splits (Glow Caption):
  - Words per caption: 1 word 417, 2 words 657, **3 words 850**, 4 words 157, 5+ 17.
  - Characters: median 11, 90% at 16 or under; 4-word captions are short words (median 16 chars, e.g. "he would wake up").
  - A long word stands alone: "encouragement", "constantly", "Subhanallah" (52 single words of 10+ chars).
  - Captions sit back to back: 2,007 of 2,042 gaps are zero. Median on screen 0.53 s.
  - Each title's `name` holds the full spoken sentence; the `<text>` holds the chunk. He corrects spelling by hand ("Fajal" -> "Fajr").
- Look lives in the template plus per-title params (font Avenir Next Condensed 85/95, yellow fill, black stroke). Copying one title from an export reproduces it exactly.

## Ask 1: transcript lane when zoomed out (Renderer)
Today `TranscriptLane.tsx` hides any line narrower than 24 px, so at Fit the lane is empty.
Change: one cell per Source thumbnail, aligned to the tile (`Filmstrip.tsx` tile maths: same `tileW`, same `toT` at tile centre). Each cell shows the line spoken at that tile's centre time; hover shows the whole line (title attr, as today). Zoom in -> more tiles -> more cells. When a line is wider than its tile (zoomed in), keep today's time-aligned lines. Cell holding your range is tinted Ice (approved range tint). Option B: lane 44 px, two lines clamped.
Kept / dropped (lane): kept label "Transcript", Ice range tint, full line on hover; dropped timestamps per cell (ruler says it), speaker names (YouTube has none), click-to-jump in the lane (Source lane already moves the playhead).

## Ask 2: captions into the Final Cut project (Engine "Transcript, names, dubs, handoff"; small Renderer settings piece)
- Per campaign, in the Final Cut fields in Settings (set once, not in the loop): "Add captions" off by default, "Caption style" (uploaded export, same pattern as "Your look"), "Characters per caption" (default 16), "Words per caption" (default 3).
- Caption style file: Liam exports one project that has one caption on it. Clipr copies that title (its effect resource, params, text-style-def, role) and only swaps the text. Template must be installed on the Mac (it is: it's his). No style uploaded -> Final Cut's Basic Title in role "Subtitles".
- Splitting rule (pending the word-rule card): take words in order; a caption never passes the character limit, except one word that alone is longer, which stands alone; stop at the word limit (recommended: one extra word allowed when it still fits the characters); break early at a sentence end or comma, or at a pause of 0.35 s or more between words (YouTube auto-captions carry no punctuation, so pauses do most of the work).
- Timing: from word timings (`VttLine.words`). Caption starts at its first word; holds until the next caption starts (back to back, as in his projects); at a pause over 1 s it ends 0.2 s after its last word. Hand-made YouTube captions have no word times: share the line's time across chunks by character count. Joined clips: map each section's words through the joined timeline; drop words outside the sections.
- Times rational and snapped to the project frame rate (fcpxml.ts already does this for clips).
- Tests: splitter unit tests from Liam's real chunks ("There is an | encouragement | to have somebody | wake you up?"); FCPXML DTD check; negative control.
- Not verifiable from cloud: real Final Cut import (add to docs/plans/mac-test-list.md).

## Mentors
TG-0385 (reveal when needed: more words as you zoom), TG-0367 (better default: 16 chars / 3 words taken from his own 2,098 captions), TG-0397 (no needless prompts: settings once per campaign, no per-clip question). Vusi 4478 (automate the repetitive manual step: he split ~35 captions per clip by hand). Alex 1129 (cut decision fatigue: two numbers, no style editor). Counterweight: Alex 2320 (stay narrow): Clipr hands over timed words in his own template and never becomes a caption editor.
