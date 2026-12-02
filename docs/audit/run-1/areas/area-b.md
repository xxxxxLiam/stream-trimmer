# Area B: Core loop: open, watch, mark

## Scope covered
Inventory 3.B: opening a video (Videos-list paste, list switch, re-open same, slow/failing info), preview transport (Space, J/K/L, hold L/J, +-5 s, speed, loop, volume button, full screen, hover hints), timeline (drag, scissors, pointer, I/O, M, flag tool, hand, zoom +/-, Fit, scrubber), joined clips (+ section, chips, fold), transcript (follow, click, drag lines, find, unicode/RTL/emoji, rolling captions, empty, 5000-cue), markers (list, Trim next flag, Both have a range + Join button present, flag at end), per-video isolation and relaunch persistence. Cutting (Clip and after) belongs to C.

## How I ran it
Worktree /home/user/audit-wt/area-B, stub /tmp/claude-0/audit/stub-B, Preview fixture (fakeYT stand-in player), stub.json rewritten per scenario (exitCode, stderr, delayMs, infos, vttFile, a 4h15 duration). One app at a time. Scripts in scripts/B/ (see README.txt there); every UI-run printed state and screenshot. Note for reruns: the first launch of an app with the fake-player reload occasionally dies; lib.cjs retries. Every tab mounts at once, so selectors must use `:visible`.

## User stories
1. Open podcast, I/O keys to mark 10 s, M flag, Space/K - PASS (s1).
2. First video, user follows the empty-timeline hint "Drag on the timeline" with the default tool - FAIL (B-1).
3. Pointer-tool drag, reverse drag, click-to-seek, drag from 0, to the end and past the edge - PASS; drag over 10 min - FAIL (B-2) (s2).
4. Mark clip 1, switch to another video from the list and back; paste a youtu.be link; paste the same video again - PASS (isolation held; re-paste selects the existing row) (s3).
5. Paste an m.youtube.com link / a non-YouTube link into the Videos search - FAIL (B-5, B-6) (s3, s3b).
6. Open a private/unavailable video (stub error string) - FAIL (B-4); slow open (7 s) - FAIL (B-7) (s4).
7. 4h15 podcast: lock a section at 1:00:00, drag a second section at 3:20:00, open the fold - FAIL (B-3) (s5b); overlap with a made clip shows "Overlaps a clip already made" - PASS.
8. Transcript: click a line, drag across lines (also upward), find "the" with Next/Previous, Escape, no-match, "İstanbul" - PASS (s7); unicode/emoji/Arabic/CJK/HTML-entity cues, rolling duplicated captions (de-duplicated to 10 rows), empty ("No transcript available"), 5000 cues (windowed 40 rows, fast) - PASS (s6). Drag snaps to whole lines, not words - B-10.
9. Markers: four M flags incl. one 3 s before the end, Trim next flag x3 (end flag clamps to 2:14:03-2:14:33), "Both have a range" + Join button appears, button disappears when none left - PASS (s9). Removing a stray flag - FAIL (B-9).
10. Re-mark: Out at 1:13:20, then I at 1:15:00; I>O, O<I, I=O, 33-minute range via keys - FAIL (B-8, B-2) (s11).
11. Relaunch after marking In/Out + flag; and with a locked section + flags + trimmed flags - flags, marker ranges and locked sections survive; plain In/Out does not (B-11) (s9, s10).
12. Preview keys: Space with focus on Play/Speed button (single toggle, PASS), speed 1/1.5/2x cycle, hover hints match spec text, loop pulls playhead back to range start, hold L = 2x then back, J at 0 / L at end clamp, Esc exits full screen (unverified, see list); J held then window blur keeps stepping (B-12 likely) (s8).
13. Ctrl+W / Ctrl+T / Ctrl+Shift+T on the open video - FAIL (B-11b merged into B-13) (s12).

## Findings

### B-1  Default timeline tool is scissors, so the hinted "Drag on the timeline" only sets an In
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Launch Preview fixture (video open, nothing marked). 2. Read the lane hint: "Drag on the timeline, or press I and O". 3. Drag from 1:00:00 to 1:05:00 on the Source lane without touching the tools.
- **Expected**: decisions-current.md Timeline: "Drag, the scissors tool and I/O all set a range"; the hint promises a drag.
- **Actual**: the scissors tool is active at start (INITIAL tool "clip"). The press sets only In 1:00:00, Out is cleared, the hint disappears, nothing says a second click is needed, and a plain click does not seek. Choosing Pointer first makes the same drag work.
- **Proof**: proof/B/B-default-tool-drag.png, scripts/B/s2.cjs
- **Suspected file**: src/renderer/src/modules/layout/hooks/useToolState.ts:20 (INITIAL tool), src/renderer/src/features/player/components/SourceLane.tsx (hint text)

### B-2  A range over 10 minutes silently becomes "no range" and Clip says "Set an end first"
- **Severity**: major
- **Status**: confirmed
- **Steps**: 1. Pointer tool, drag 0:16:40 to 0:33:20 (or I at 0:16:40, O at 0:50:00). 2. Look at the header and hover Clip.
- **Expected**: plain-sentence error with a next step (brief: errors are a plain sentence, nothing lost); Clip reason must match the cause.
- **Actual**: header shows In only and Out "—", the previous range is gone, no message anywhere (the validation text "Clip length capped at 10 minutes" is never rendered), and the Clip reason reads "Set an end first: click the timeline or press O" although an end was set. Same for an O pressed with no I when the playhead is more than 10 min in (range 0 to playhead is invalid and invisible).
- **Proof**: proof/B/B-drag-over-10min.png, proof/B/B-over10-keys-reason.png, scripts/B/s2.cjs, s11.cjs
- **Suspected file**: src/renderer/src/modules/clipper/hooks/useClipRangeState.ts:42-48; src/renderer/src/features/player/utils/clipDestination.ts:clipReason; src/renderer/src/features/player/hooks/usePickedRange.ts

### B-3  Dragging a second, far-away section: the axis folds mid-drag and the end lands on the wrong time
- **Severity**: major
- **Status**: confirmed
- **Steps**: 1. Open a 4h15 video (stub duration 15300), pointer tool. 2. Drag 1:00:00-1:01:00, press + section. 3. Press at 3:20:00 and drag right to 3:20:45 (scripts/B/s5b.cjs).
- **Expected**: section 2 = the 45 s dragged; "Joined sections far apart: Both sections stay at a normal zoom" (decisions Timeline).
- **Actual**: as soon as the drag creates a range, joined=true and the axis switches from linear to folded under the pointer. The end is converted with the new axis: section 2 came out 2 s (total 1:02) instead of 0:45 (one run also 17 s). The user sees the timeline jump mid-drag. The locked section 1 is not an obstacle to this; any two sections more than about 2 min apart trigger it.
- **Proof**: proof/B/B-joined-middrag.png, proof/B/B-joined-drag-fold.png, scripts/B/s5b.cjs
- **Suspected file**: src/renderer/src/features/player/hooks/useTimelineController.ts:68-69 (axis chosen from live `joined`), :onLanePointerMove

### B-4  Opening a video that fails shows the raw yt-dlp text including "exitCode=1"
- **Severity**: major
- **Status**: confirmed
- **Steps**: 1. Stub exitCode 1, stderr `ERROR: [youtube] newvid00001: Private video. Sign in if you've been granted access to this video`. 2. In the Videos search paste https://www.youtube.com/watch?v=newvid00001, Enter.
- **Expected**: a plain sentence and a clear next step (brief); the clip-failure path already has a cause/action table.
- **Actual**: the workspace is replaced by the Start screen with a red box: "ERROR: [youtube] ... exitCode=1". No retry, no "sign in" pointer, and the failed link stays as a tab in settings.json until Ctrl+W. The same happens for the DNS-failure string. Not verified against real YouTube.
- **Proof**: proof/B/B-private-raw-error.png, scripts/B/s4.cjs
- **Suspected file**: src/main/features/engine/utils/errors.ts:fullErrMessage (used by the info route); src/renderer/src/features/start

### B-5  A link without https:// (m.youtube.com, music.youtube.com) pasted into Videos becomes a search pill
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Paste `m.youtube.com/watch?v=newvid00002` in "Search or paste a link", Enter.
- **Expected**: extractVideoId accepts scheme-less YouTube links; the video opens.
- **Actual**: it becomes a filter pill, "No video matches."; the long pill squeezes the input to 0 px wide so nothing can be typed until the pill is clicked.
- **Proof**: scripts/B/s3.cjs (prints "No video matches", input width 0)
- **Suspected file**: src/renderer/src/features/workspace/utils/videoList.ts:looksLikeLink

### B-6  A non-YouTube or channel link pasted into Videos strands the user on the Start screen
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. In Videos search paste https://example.com/foo, Enter.
- **Expected**: refuse in place with a plain sentence; keep the open video on screen.
- **Actual**: a new empty tab is added and made active; the whole workspace is replaced by the cold Start screen with the link in its field and no message. The only way back is a hidden shortcut (Ctrl+1 or Ctrl+W). The bad tab is persisted.
- **Proof**: proof/B/B-badlink-start-screen.png, scripts/B/s3b.cjs
- **Suspected file**: src/renderer/src/features/workspace/hooks/useVideosController.ts:submit

### B-7  Slow open shows a bare Start screen with no progress
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Stub delayMs 7000. 2. Paste a new video link in Videos.
- **Expected**: the "Opening..." row / "Opening the video... the transcript follows." state.
- **Actual**: for the first seconds the window is the Start screen with the link in the field and no spinner or cancel; the workspace and the old video are hidden meanwhile.
- **Proof**: proof/B/B-slow-open-start-screen.png, scripts/B/s4.cjs
- **Suspected file**: src/renderer/src/features/workspace/hooks/WorkspaceContext.tsx (addTab shows blank tab until info), start gate

### B-8  Re-marking In after Out (or Out before In) is silently clamped to a 1-second range
- **Severity**: minor (high impact if unnoticed; workaround: set Out first)
- **Status**: confirmed
- **Steps**: 1. I at 1:12:04, O at 1:13:20. 2. Seek to 1:15:00, press I.
- **Expected**: In = 1:15:00 (and the old Out cleared or the pair swapped).
- **Actual**: In becomes 1:13:19, Out stays 1:13:20, "0:01 clip length". O earlier than In gives Out = In+1. No message.
- **Proof**: scripts/B/s11.cjs (lines "then I at 4500", "I@5000 then O@4900")
- **Suspected file**: src/renderer/src/modules/clipper/hooks/useClipRangeState.ts:67-74

### B-9  No way to remove a flag
- **Severity**: minor
- **Status**: confirmed (UI) 
- **Steps**: 1. Press M twice at different spots by mistake. 2. Open Markers, look for a remove control (rows only open; flag tool only adds).
- **Expected**: a mistaken flag can be deleted; Trim next flag should not open 30 s around junk.
- **Actual**: removeFlag exists in useFlagsState but nothing calls it; flags persist forever per video.
- **Proof**: proof/B/02-markers-list.png, grep `removeFlag` shows no caller
- **Suspected file**: src/renderer/src/shared/hooks/useFlagsState.ts:47, features/markers/components/MarkersPanel.tsx

### B-10  Transcript drag snaps to whole caption lines, not words
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Transcript tab, drag across rows 2 to 4 of podcast214.vtt.
- **Expected**: decisions: "drag across lines to set the range, snapping to words".
- **Actual**: range = line edges (1:12:04-1:12:23). The timeline drag does snap to words when the captions carry word times (the stub's words.vtt returns word times from /api/transcript); not exercised end to end.
- **Proof**: scripts/B/s7.cjs, s13.cjs
- **Suspected file**: src/renderer/src/features/transcript/components/TranscriptColumn.tsx (snapRangeByIndex)

### B-11  The picked In/Out range (not yet locked) and the playhead are lost on relaunch
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. I, move, O, M. 2. Wait 1.5 s, quit, relaunch with the same settings.
- **Expected**: brief: ranges survive a relaunch; crash note "reopen where you were".
- **Actual**: flags, locked sections (+ section) and marker ranges persist; the In/Out and playhead do not (tab record only holds `segments`).
- **Proof**: scripts/B/s10.cjs, scripts/B/s9.cjs
- **Suspected file**: src/renderer/src/features/workspace/hooks/WorkspaceContext.tsx:42,495

### B-12  Held J shuttle keeps stepping back if the keyup is lost
- **Severity**: polish
- **Status**: likely
- **Steps**: hold J, switch windows (blur) before releasing.
- **Expected**: shuttle stops on window blur.
- **Actual**: the 250 ms interval keeps seeking back 2 s per tick (my synthetic blur did not stop it) until a J/L keyup arrives. Real window blur not exercised.
- **Proof**: scripts/B/s8.cjs (t 4320 to 4312 after blur)
- **Suspected file**: src/renderer/src/features/player/hooks/usePreviewEffects.ts (no blur listener)

### B-13  Browser-tab shortcuts remain: Ctrl+W removes the open video with no prompt and drops its In/Out
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Mark In/Out and a flag. 2. Press Ctrl+W. 3. Press Ctrl+Shift+T. 4. Press Ctrl+T.
- **Expected**: one-video-at-a-time model with no tabs; removal only via the Videos list with Undo.
- **Actual**: Ctrl+W removes the video from the list instantly (only a confirm when it has locked sections); Ctrl+Shift+T brings the row back but the In/Out is gone; Ctrl+T opens an empty tab and the Start screen. After closing, the active video jumps to the last in the list (and switches campaign).
- **Proof**: proof/B/ (s12 output), scripts/B/s12.cjs
- **Suspected file**: src/renderer/src/features/workspace/hooks/WorkspaceContext.tsx:~290 (key handler)

## Unverified (needs real network/Mac/Windows)
- Real YouTube player: play, loop, shuttle and speed run against the fakeYT stand-in (time does not advance by itself, so hold-L timing, loop wrap on a playing video and caption sync are not real-time proven).
- Esc leaving full screen: synthetic Escape under xvfb does not exit the Fullscreen API; button entry worked. Volume popover opened but its slider was not driven.
- Real transcripts, storyboards/filmstrip thumbnails, real yt-dlp error texts, dubbed audio.
- Trim next flag then Clip, Join output file (area C).

## Passed
Space/K/J/L/+-5 s with clamp at 0 and the end; Space with focus on a button toggles once; speed cycle; hover hints text matches spec; loop seeks back into the range; scissors (two clicks, order-independent); pointer drag incl. reverse and to the edges; click seeks; zero-length drag treated as click; I=O gives 1 s; M dedupes; flag tool; zoom +/- and Fit; hand; scrubber click/arrow/End; overlap warning; sections chips, remove, total, fold button opens the fold; per-video isolation (range and flags stay with their video across switching and relaunch); re-pasting an open link selects it; transcript click/drag/find/Escape, unicode/emoji/RTL cues, rolling-caption dedupe, empty and 5000-cue transcripts; markers list, Both have a range + Join, Trim next flag incl. flags at the end; no page errors in any run.
