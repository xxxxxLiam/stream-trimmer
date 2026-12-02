# Area B (core loop: open, watch, mark, timeline, transcript, left panels): run 3

Branch `rebuild/canvas` at `aaa7abc`. Helper B. No product code changed. Not verified against real YouTube (fake player `fakeYT.js`, stub yt-dlp).

## Scope covered
- Run 2 re-checks: B2-1..B2-10 (re-run run 2 scripts r2-03/04/05/08/09/10/11/12/13/16/17/19/20/21/22 plus new n2, n3), V18-T-1..T-13 (all tN scripts, `vt.cjs` verifier, plus n4 for T-9 and n1/n5 for T-11).
- Regression hunt around the files changed since run 2 (timeline controller and axis, tools, zoom slider, labels, Help text; start/back flow; Done undo; transcript find).
- New stories on the v18 timeline: tools A/B/D/F/H/Z, Select range, zoom and pinch anchoring, vertical scroll, short and very long videos (45 s, 23 h, 100 h), tool keys mid-gesture, keyboard route to tools, I/O at the edges.
- Not covered in run 3 (time box): see "Unverified / not covered".

## How I ran it
Worktree `/home/user/audit-wt/area3-B` at aaa7abc, stub root `/tmp/claude-0/audit/stub3-B` linked as `node_modules/electron/dist/resources/bin`, real ffmpeg, fake yt-dlp, `fakeYT.js`. One app at a time under `xvfb-run`. Scripts: `/mnt/project-files/audit/run-3/scripts/B/` (run with `bash run.sh <script>.cjs`; `tlib.cjs`/`vlib.cjs`/`lib.cjs` retargeted to the run 3 stub). `vlib.drag` now presses `d` first because a Pointer drag no longer sets a range (since #120/#126 that is Select range on D); old run 2 scripts that dragged with Pointer needed that. Output captures: `proof/B/*-output.txt` and `proof/B/t*.txt`, `n*.txt`. The machine was loaded (7 helpers); `t2-zoom-scrub.cjs` hit its 300 s timeout after zoom step 40 (no failure, just slow).

## Run 2 findings

| ID | Run 2 | Run 3 | One-line proof |
|---|---|---|---|
| B2-1 Back after failed open | major | **fixed** | Two failed pastes: both screens say "Back to Podcast #214, the long talk", Back lands on it, settings.json tabs unchanged (3, no "New tab" rows). n3-backrows, r2-04 |
| B2-2 joined total over 10 min | major | **fixed** | 6:00 + 6:00 joined: Clip dimmed, reason "Clips can be up to 10 minutes. This one is 12:00." r2-11 |
| B2-3 In/Out with one end missing | minor | **fixed** | I alone: "Set an end first: click the timeline or press O"; O alone: "Set a start first". Side effect: B3-1. r2-10 |
| B2-4 no Undo after Done on open video | minor | **fixed** | Done on the open video shows `Moved "Podcast #214…" to Done · Undo`. r2-19 |
| B2-5 share text with link, input 0 px | minor | **fixed** | Visible input measures 226 px after pasting the long text (was 0). r2-22 (still becomes a pill; not retested whether the link opens) |
| B2-6 drag inside one caption line | minor | **fixed** | Drag believe..number inside one line sets In 1:12:46, Out 1:12:49. r2-08 |
| B2-7 find ignores accents | polish | **fixed** | cafe, istanbul, naive each 1/1. r2-08 |
| B2-8 hint wrong for Flag/Hand/Zoom | polish | **fixed** | Hint per tool: pointer "Choose Select range, then drag…", flag "Flags mark a spot; use Select range…", hand, zoom likewise. n2-hints |
| B2-9 Ctrl+Enter over cap says nothing | polish | **still broken** | 16:40 range, Ctrl+Enter: no alert/status/tooltip text appears, only the hover reason on the dimmed Clip. r2-21, r2-11 |
| B2-10 README "no length cap" | minor | **fixed** | README.md:78 now "A clip can be up to 10 minutes". grep |
| V18-T-1 zoomed drag-scrub drifts | major | **fixed** | Zoom 60 via + (no focus), drag 30%..70%: playhead 3913..4109 in ten even steps, ruler fixed at 1:03:00..1:10:00. t3-focus; 4 h video: 7048..7390, ruler fixed (vt14400) |
| V18-T-2 pinch zoom not anchored | major | **fixed** | Time under pointer 1613 s before, 1616, 1618, 1619, 1620, 1620 after five steps (4 h: 2878 to 2889; pointer at 80%: stays 2907). t3-focus, vt14400 |
| V18-T-3 scissors second click earlier wipes range | minor | **fixed** | Click 0.3 then 0.2 gives 0:26:53..0:40:23 (13:30). t7 |
| V18-T-4 edge dragged past other edge clears range | minor | **fixed** | Pull end edge past start: range flips, 0:29:11..0:40:23, kept after release. t5, t4 |
| V18-T-5 built clip label 18 px "P" | minor | **fixed** | Built clip shows "Podcast Long" outside the bar. proof/B/T5-built-clip-label.png |
| V18-T-6 neighbour clips overlap, labels collide | minor | **partly fixed** | Labels no longer print over each other (only 01, 04, 06, 07 shown); the 18 px bars of 02/03/04 still stack at Fit and can only be told apart when zoomed. t10-labels-8073 |
| V18-T-7 flag/range/scissors skip clip bars | minor | **fixed** | Flag tool pressed on a made-clip bar drops a flag (before [], after [460]). t10 |
| V18-T-8 zoom slider press-only, 3 px | minor | **fixed** | Drag to 0.3, 0.5, 0.8 gives zoom 30, 50, 80; slider is 44 px high. t15 |
| V18-T-9 slider top dead | polish | **partly fixed** | 600 s video: zoom 70, 80, 90 now differ (0:04:40..0:05:20, 0:04:45..0:05:15, 0:04:45..0:05:10) but 90 and 100 are identical; 8073 s video: all steps differ. n4-zoomscale |
| V18-T-10 Help says bottom right | polish | **fixed** | helpContent.ts:258 "at the top right of the timeline" (and a test forbids "bottom right") |
| V18-T-11 Alt keeps zoom-in cursor | polish | **fixed** | Zoom tool, Alt held: cursor zoom-out. n1 N11 |
| V18-T-12 keys under Help drawer | polish | **fixed** | Help open, typed z b: tool stayed Pointer; Settings open, d and m: no tool change, no flag. t11 |
| V18-T-13 relaunch loses tool and zoom | polish | **unchanged (by design?)** | After relaunch tool Pointer, view re-fitted to the range; range, flag, playhead kept. t13 |

## Run 1 leftovers

| ID | Run 2 verdict | Run 3 |
|---|---|---|
| B-4 raw yt-dlp text, Back link broken | partly fixed | **fixed** (B2-1 above; sentences "This video is private." with Try again still there, r2-04) |
| B-5 scheme-less link pill, 0 px input | partly fixed | **fixed** (B2-5 above) |
| B-1, B-2, B-8, B-9, B-13 | fixed in run 2 | re-run cheaply: B-1 (n2-hints), B-2 (r2-21 reason text), B-8 (r2-10), B-9 flag removal (r2-13 "after remove #2" list), B-13 Ctrl+W/Ctrl+T (r2-16: tab count 3 unchanged) all still hold |
| B-3, B-6, B-7, B-10, B-11, B-12 | fixed in run 2 | not re-run (fixed in run 2) |

## User stories
1. **Zoom to the exact word and scrub (run 2 story 3).** Zoom in with +, drag the playhead along, view stays put and the playhead follows the pointer on 8073 s and 14400 s videos. PASS (t3, vt).
2. **Pinch on the trackpad at the 26-minute mark.** Time under pointer stays 1613..1620 s over five steps; at max zoom it holds. PASS.
3. **Mark with the scissors, end first.** Click 0.3 then 0.2 gives a normal range. PASS (t7). Same spot twice (n1 N1): second click does nothing, start stays. PASS.
4. **Flip a range by pulling an edge past the other.** Flips, no wipe. PASS (t5, t8).
5. **Two videos' worth of keys.** 150 random tool/I/O/M keys plus clicks: no page errors, one visible timeline, state consistent. PASS (n1 N8).
6. **Tool key in the middle of a drag, Esc in the middle of a drag.** Key switches the tool and the drag still finishes as a range (N2, ok); Esc does not cancel the drag, the range is committed (N3, B3-2). PARTLY.
7. **Flag a spot twice, dbl-click elsewhere.** Dedup, two flags. PASS (n1 N4); flag tool on a made clip bar works (t10).
8. **Short and huge videos.** 45 s, 23 h and 100 h videos: Select range drag and pointer click land within a pixel's worth of the intended times, zoom 100 shows a 25 s window. PASS (n5). At 100 h the Fit ruler has 49 two-hour labels in 1286 px; not a realistic video, not filed.
9. **Resize the window.** 1000x640 and 900x560 keep the lane mapping correct and all six tool buttons visible. PASS (t9, n1 N9).
10. **Keyboard only.** Space on a focused tool button changes the tool and does not toggle play; Enter selects Flag; tool letters inside text fields do nothing; Ctrl+F from the Videos tab does nothing (B3-3). PARTLY.
11. **A clipper with a bad link, twice, then Back.** Plain sentence, Try again, Back returns to the open video; no stray rows. PASS (n3).
12. **A joined clip over ten minutes.** Reason shown on the dimmed Clip. PASS (r2-11); Ctrl+Enter itself is silent (B2-9).
13. **Mark an end that is before the start.** O at 3000 with an In at 4000: In disappears, Out is stored but shown as a dash (B3-1). FAIL (minor).
14. **Done on the open video then reopen.** Undo line shows; reopened video keeps In/Out and flag. PASS (r2-19, r2-20).
15. **Find in the transcript with accents, drag inside one line, drag across lines.** All set the right range / counts. PASS (r2-08).

## Findings

### B3-1  An Out pressed before the In throws the In away and the Out is stored but shown as "—"
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Open the Preview/Workspace video (podcast214), press A. 2. Seek 4000 s, press I; seek 4600 s, press O (range 1:06:40 to 1:16:40, 10:00). 3. Seek 3000 s and press O. 4. Read the header range and the Clip button label; read settings.json tab `picked`.
- **Expected**: decisions-current.md: errors/odd input never silently drop what the clipper marked. The scissors tool flips ("whichever side") and an I after Out keeps the In; O before In should do the same or keep the earlier In.
- **Actual**: In and Out both show "—", the Clip reason says "Set a start first", and `picked` is `{"start":"","end":"00:50:00"}`: the Out is stored but not shown, the earlier In (1:06:40) is gone. A mis-timed O therefore loses the part the clipper had just marked, and an invisible Out may later combine with a new In.
- **Proof**: scripts/B/n7-edges.cjs, proof/B/n7-edges.txt (last lines), proof/B/01-o-before-in.png, run 2 line "O @3300 (before In 3400)" in proof/B/r2rerun-output.txt
- **Suspected file**: src/renderer/src/modules/clipper/hooks/useClipRangeState.ts (the Out-before-In branch of the mark-out handler)

### B3-2  Esc during a Select range drag does not cancel it
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Press D. 2. Press the mouse on the Source lane at 60%, move to 70%. 3. Press Esc. 4. Move on to 80%, release.
- **Expected**: Esc backs out of a gesture (it already backs out of scissors and drawers).
- **Actual**: the drag keeps going and the range is committed (1:20:46..1:47:40 in the run); the previous range is replaced.
- **Proof**: scripts/B/n1-stories.cjs (N3), proof/B/n1-stories.txt
- **Suspected file**: src/renderer/src/features/player/hooks/useTimelineController.ts (range drag handler has no keydown Esc path)

### B3-3  Ctrl+F ("Search the transcript") does nothing unless the Transcript tab is already open
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Open the app with the Videos tab showing (default). 2. Press Ctrl+F. 3. Check the focused element and the selected left tab.
- **Expected**: the Help list says "Ctrl F: Search the transcript"; pressing it from any tab should open the Transcript tab with the search box focused (the clipper is usually on Videos when she thinks of it).
- **Actual**: focus stays on BODY and the tab stays Videos; typed letters then fire tool keys (d, f, h, m pick tools and drop flags), so a clipper who types her search term changes tools and drops flags instead. On the Transcript tab Ctrl+F focuses the box correctly.
- **Proof**: scripts/B/n1-stories.cjs (N12), proof/B/n1-stories.txt; t11-keys.txt line "typed in transcript search: tool Hand flags [600,700] active BODY"; t12-keys2.txt "Ctrl+F on Transcript tab -> active INPUT"
- **Suspected file**: src/renderer/src/features/transcript/components/TranscriptColumn.tsx:225 (the Ctrl+F listener lives in the column, which is unmounted when another tab shows)

## Unverified / not covered in run 3
- Needs real YouTube: real captions with word times, real filmstrip, real player state, real playback while scrubbing, Esc leaving full screen.
- `t2-zoom-scrub.cjs` for zoom 50..100 on 8073 s and 600 s (timed out under load after zoom 40; zoom 0..40 within 2 s error); scrub accuracy at those steps is covered only by t3/vt at zoom 60 and 100 (pinch).
- Not re-run: run 2 scripts r2-01/02/06/07/14/15/18 (open flows, slow open, picked range persistence, joined drag fold), s-series run 1 scripts; fixes for those were not touched by the files changed since run 2 except those listed above. They are "not covered in run 3".
- Clip-button after cut (area C), out point past the end import (#156, area C).
- Pill result of a pasted share text (does the link open) after B2-5.
- Real macOS key labels.

## Passed (proved in the running app)
Tool keys A B D F H Z (both cases) and tooltips; cursor per tool across ruler, Source, Clips and empty space; modifiers do nothing; letters in search/clip-name/settings fields do nothing; Help and Settings drawers swallow tool letters; pointer click and drag land on the ruler's time (8073 s, 14400 s, 45 s, 23 h, 100 h); Select range drag, reversed drag, 2 px drag ignored, clamping at both lane ends, edge resize and flip; scissors flip; zoom limits 0..100, slider drag and keys; Zoom tool click and Alt-click out; Hand pans and clamps, no-op at zoom 0; shift+wheel and deltaX pan; vertical scroll of tracks with wheel and keyboard under a sticky ruler; Tab reaches "Timeline tracks"; window resizes keep mapping; Fit frames the range; made-clip labels no longer collide; built clip shows its name; Back after failed open, plain error sentences, Try again; joined cap reason; flag add/dedupe/remove; Done with Undo; transcript find with accents, cross-line and in-line drags; hint per tool. 0 page errors in every run.
