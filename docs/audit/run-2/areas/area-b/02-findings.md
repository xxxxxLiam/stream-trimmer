## Findings

### B2-1  "Back to ..." after a failed open goes to the wrong video, then loops on the failed link
- **Severity**: major
- **Status**: confirmed
- **Steps**: 1. Launch Preview fixture (podcast214 open, Acme). Stub exit 1 with stderr `ERROR: [youtube] x: Private video.` 2. Paste https://youtu.be/newvid00001 in Videos: window becomes the Start screen, "This video is private." and "Back to Q3 town hall". 3. Click Back: lands on Q3 town hall (campaign Nova), not Podcast #214. 4. Paste a second failing link (newvid00002): the screen now says "Back to New tab". 5. Click Back repeatedly. 6. Look at the Videos list after any Back: "New tab" rows. 7. Check settings.json tabs.
- **Expected**: Back returns to the video the clipper was on (and its campaign); a failed link leaves no stray row. decisions-current.md: errors give a clear next step, nothing lost. icp.md: several campaigns a day, so a silent campaign switch matters.
- **Actual**: `other` is the last non-active tab with a URL in list order, so it is the last video, in another campaign. After a second failure it is the earlier failed tab, whose open fails again with the same message, so Back never leaves. Failed links are kept as tabs (`newvid00001`, `newvid00002` in settings.json, "New tab" rows in Videos). The only ways out are Ctrl+1..9 (hidden) or pasting a good link.
- **Proof**: proof/B/B2-back-wrong-video.png, proof/B/B2-back-loop.png, scripts/B/r2-05.cjs, r2-04.cjs
- **Suspected file**: src/renderer/src/features/start/hooks/useStartController.ts:54 (`const other = [...ws.tabs].reverse().find(...)`: should be the previously active video, and skip tabs with no loaded info); src/renderer/src/features/workspace/hooks/WorkspaceContext.tsx (addTab keeps the failed tab)

### B2-2  A joined clip over 10 minutes is not caught: Clip stays on and the failure blames YouTube
- **Severity**: major
- **Status**: confirmed
- **Steps**: 1. Pointer tool. 2. Drag 0:10:00 to 0:16:00, press + section. 3. Drag 0:33:20 to 0:39:20 (stub video 2:14:33, total 12:00). 4. Hover Clip, then press Ctrl+Enter.
- **Expected**: the same plain reason as for a single range: "Clips can be up to 10 minutes. This one is 12:00." The engine enforces the cap on the joined total (src/main/features/engine/services/segments.ts:64-68).
- **Actual**: header shows 12:00 clip length, Clip is lit, no reason on hover. Pressing Clip makes a "New clip" row in Export with the red sentence "YouTube stopped the download. Clipr is updating its download tools and will try once more." and a Retry that can never succeed. Control run: a 1-minute clip with the same stub saves normally.
- **Proof**: proof/B/B2-joined-12min-clip-wrong-cause.png, proof/B/B2-joined-over-cap.png, scripts/B/r2-11.cjs, r2-12.cjs
- **Suspected file**: src/renderer/src/features/player/hooks/useClipController.ts:42 (`rangeSeconds` is the current range only; should be `sectionsLength(clipSections(...))`); src/renderer/src/features/clips/utils/clipFailure.ts:53 (no case for the cap error)

### B2-3  An In with no Out, or an Out with no In, reads as a real range; Clip can cut from 0:00:00
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Pointer tool, seek 0:50:00, press I. Read the header and hover Clip. 2. Fresh start: seek 0:05:00, press O. 3. Seek 0:05:00, press I then O at the same spot.
- **Expected**: decisions-current.md "Clip can't run: ... Set an end first"; a range is two points the clipper chose.
- **Actual**: (1) In 0:50:00, Out shows 2:14:33 (video end), length 1:24:33, and Clip says "Clips can be up to 10 minutes. This one is 1:24:33." instead of "Set an end first". The scissors tool's first click does the same. (2, 3) Out alone or an Out at or before the In shows In 0:00:00 and Clip is enabled for 0:00:00 to 0:05:00, so a slip of the keys makes a clip from the start of the video. Nothing says the start was assumed.
- **Proof**: proof/B/B2-inout-rules.png, scripts/B/r2-10.cjs (output lines "I only @3000", "I and O same moment @300")
- **Suspected file**: src/renderer/src/modules/clipper/hooks/useClipRangeState.ts:25-35 (start 0 and end `duration` stand in for an empty field), src/renderer/src/features/player/utils/clipDestination.ts:36 (`hasRange`)

### B2-4  Done on the open video shows no Undo line
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Hover the open video's row in Videos and press the x (Done with this video). 2. Look for "Moved ... to Done · Undo". 3. Repeat on a video that is not open.
- **Expected**: decisions-current.md and the panel code: Done videos fold away with an 8 s Undo line.
- **Actual**: for a non-open video the line appears. For the open one the app switches to the next video and there is no Undo line (`[role=status]` empty). The video is in the Done fold and reopens with its In/Out and flag intact, so nothing is lost, but the one place where a mis-click is most likely has no quick undo.
- **Proof**: proof/B/B2-done-active-no-undo.png, scripts/B/r2-19.cjs, r2-20.cjs
- **Suspected file**: src/renderer/src/features/workspace/hooks/useVideosController.ts:70-78 (undo state is lost when the active tab changes; probably the panel remounts)

### B2-5  A share text with a link in it becomes a pill and the search box collapses to 0 px
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Paste "watch this https://youtu.be/newvid00002 it is great" into "Search or paste a link", Enter.
- **Expected**: the link is found and opens, or a sentence says what is wrong; the box stays usable.
- **Actual**: it becomes a filter pill, "No video matches."; the pill text wraps over the search icon, the input is 0 px wide (all three input instances measured 0) and "Clear filters" is not offered; only the pill's x brings the box back.
- **Proof**: proof/B/B2-long-pill-input-0px.png, scripts/B/r2-22.cjs
- **Suspected file**: src/renderer/src/features/workspace/utils/videoList.ts (linkKind: no link search inside text), src/renderer/src/shared/components/PillSearch.tsx (input min width)

### B2-6  Dragging inside one caption line does not set a range
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Transcript tab (word-timed captions). 2. Drag from the 1st to the 5th word inside one line.
- **Expected**: decisions-current.md "drag across lines to set the range, snapping to words"; a phrase inside one line is the usual pick.
- **Actual**: treated as a click: the playhead jumps to the line start and no range is set. A range needs two lines (then it snaps to words correctly).
- **Proof**: scripts/B/r2-09.cjs ("in-line drag row2": range unchanged, fakeT 4344.3), r2-08.cjs ("same line drag believe->number")
- **Suspected file**: src/renderer/src/features/transcript/components/TranscriptColumn.tsx:244-250 (`d.a === d.b` returns before the word snap; compare `pa`/`pb` fractions first)

### B2-7  Find-in-page ignores accents the way a browser's does not
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Transcript with "Café", "İstanbul", "naïve". 2. Search "cafe", "istanbul", "naive".
- **Expected**: matches (accent-insensitive like browser find).
- **Actual**: 0/0 for all three; the exact spelling matches. Case and cross-line phrases work.
- **Proof**: scripts/B/r2-08.cjs (counts "0/0")
- **Suspected file**: src/renderer/src/features/transcript/components/TranscriptColumn.tsx `highlight` and the match search (needs normalize("NFD") without marks)

### B2-8  The first-clip hint says "Drag on the timeline" while Flag, Hand or Zoom is selected
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. PreviewFirst fixture. 2. Choose the Flag, Hand or Zoom tool and read the lane hint.
- **Expected**: hint matches what the tool does ("hint per tool").
- **Actual**: only scissors and pointer are right; the other three show the pointer's hint, but a drag with them does not pick a range.
- **Proof**: scripts/B/r2-17.cjs
- **Suspected file**: src/renderer/src/features/player/utils/laneTools.ts:pickHintLead

### B2-9  Ctrl+Enter on an over-cap or empty range does nothing and says nothing
- **Severity**: polish
- **Status**: likely
- **Steps**: 1. Pointer drag 0:16:40 to 0:33:20. 2. Press Ctrl+Enter. 3. Look for any sentence.
- **Expected**: the same reason as the Clip hover, shown where the keyboard user is looking.
- **Actual**: nothing runs (good) and nothing visible changes; the reason exists only as the hover, focus and spoken label of the dimmed Clip button.
- **Proof**: scripts/B/r2-21.cjs
- **Suspected file**: src/renderer/src/features/player/hooks/useClipController.ts (keyboard path)

### B2-10  README says "There is no length cap" but a clip is capped at 10 minutes
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Read README.md line 78. 2. Search the code for the cap.
- **Expected**: the README matches the product (icp.md: sources run to multi-hour, clips themselves are short).
- **Actual**: the cap is still there: `MAX_CLIP_SECONDS = 600` in src/renderer/src/shared/utils/clip.ts:6 and src/main/features/engine/utils/engineConfig.ts:9, enforced on every clip request (services/segments.ts:68 "Clip length capped at 600 seconds (10 minutes)"), and the UI now explains it ("Clips can be up to 10 minutes"). README.md:78 says "a 1-minute clip from a 3-hour podcast comes down in seconds. There is no length cap." Contradiction either way; a decision from Liam is needed on which is true.
- **Proof**: grep output: README.md:78, clip.ts:6, engineConfig.ts:9, segments.ts:68
- **Suspected file**: README.md:78

## Unverified (needs real network/Mac/Windows)
- Real YouTube: real error strings for private, age, members, live and sign-in (the sentences are checked against stub stderr text only), real captions with word times, real filmstrips, real player play state.
- Esc leaving full screen and real window blur for J shuttle (native Chromium behaviour; the synthetic key and `blur` event were used).
- Playhead restore after relaunch (the fake player forces its start time).
- Real macOS key labels for the Cmd chords.

## Passed (proved in the running app)
Scheme-less, shorts and embed links open; bad links refuse in place; failed and slow opens give plain sentences with Try again and "Opening…"; Space on focused buttons presses them once and never double-toggles play; typing I/O/M/J/K/L in the search box types; J/K/L, Back 5, Forward 5 clamp at 0 and the end; shuttle stops on blur; loop; speed; Clip over the cap is dimmed with a plain reason; I/O reversal starts a fresh range; word snapping on transcript drags (line to line), shift extend and keyboard extend; find with highlight, next/prev/Enter/Shift+Enter, wrap, cross-line phrase, no crash on odd characters; joined section drag keeps its axis; flags add, de-duplicate, remove, trim; Done and reopen keep In/Out and flags; per-video In/Out and flags persist through switch and relaunch; Ctrl+W/T do nothing; Shift+N opens the next video. 0 page errors in every run.
