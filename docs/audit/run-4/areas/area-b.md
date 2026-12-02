# Area B (core loop: open, watch, mark, timeline, transcript, left panels): run 4

Branch `rebuild/canvas` at `f5365db`. Helper B. No product code changed. Not verified against real YouTube (fake player `fakeYT.js`, stub yt-dlp).

## Scope covered
- Every run 3 finding in area B (B3-1, B3-2, B3-3, V18-T-6, V18-T-9, B2-9) re-run.
- Streak re-checks: run 1 leftovers B-1..B-13, run 2 B2-1..B2-10, V18-T-1..T-12 (re-run cheaply with the run 3 scripts, retargeted).
- Items run 3 listed as "not re-run": r2-02 (open flows, bad links), r2-06 (slow open, double paste, switch mid-open), r2-07 (keys and Space), r2-13 (flags, Trim next flag, join), r2-14 (per-video state, relaunch), r2-15 (joined drag fold, partly: see note), r2-16 (Ctrl+W/T), r2-08/09 (transcript).
- Regression hunt around commit 40263a8 (the only commit since run 3 that touches area B code): Out-before-In storage, Ctrl+F listener moved to App.tsx, Esc handler during range drag, stacked clip bars, zoom curve, Ctrl+Enter reason, ClipsLane label colours.
- Lead check from area F: the "Story Never" lane control with colour rgba(0,0,0,0) (see B4-1).
- Not covered in run 4: real YouTube items (list below).

## How I ran it
Worktree `/home/user/audit-wt/area4-B` at f5365db, stub root `/tmp/claude-0/audit/stub4-B` linked as `node_modules/electron/dist/resources/bin`, real ffmpeg, fake yt-dlp, `fakeYT.js`, one app at a time under `xvfb-run`. Scripts in `scripts/B/` (run with `bash run.sh <name>.cjs`; run 3 scripts retargeted, new ones are `b4-*.cjs`). Captured output in `proof/B/` (`b4-*.txt`, `chain1..4.txt` are raw outputs of the re-run scripts). Note: fakeYT's `window.__fakeYTPlayer` points at the most recently created player, so scripts that switch tabs then set the playhead through it hit the wrong player; stories after a tab switch seek by clicking the timeline instead.

## Run 3 findings

| ID | Run 3 | Run 4 | One-line proof |
|---|---|---|---|
| B3-1 O before I loses the In | confirmed (minor) | **fixed** | I 4000, O 4600, then O at 3000: readout "1:06:40 / 0:50:00", In kept, Clip reason "The end has to come after the start"; a later I at 5000 starts fresh, O at 5300 gives 5:00. Ctrl+B and Ctrl+L on the inverted pair say "Mark a part first", bank stays empty, + section disabled, relaunch keeps it. b4-regress.txt, b4-inv.txt, n7-edges |
| B3-2 Esc mid-drag | confirmed (polish) | **fixed** | Select range drag then Esc then move and release: range unchanged (0:25:00..0:33:23 before and after); edge drag + Esc also restores. b4-regress.txt |
| B3-3 Ctrl+F only on Transcript tab | confirmed (minor) | **fixed** (one edge, see B4-2) | From Videos, Markers, Export, History: focus lands in `#ui-transcript-search`, typed "hd" goes into the box, tool unchanged. With Help open, focus goes to Help's own search. On the Start screen: no hijack, no errors. b4-regress.txt, b4-cf.txt |
| V18-T-6 clip bars overlap | partly fixed | **partly fixed** | Overlapping bars now stack into rows (12 px, or 8 px for four) and each bar is clickable and in Tab order (b4-stack.txt). But rows are packed on true clip length while bars have an 18 px minimum, so 02 and 04 (and 05 and 06) still overlap by about 5 px in the same row. proof/B/b4-stack-zoom0.png. Polish |
| V18-T-9 slider top dead | partly fixed | **fixed** | 600 s: 90 gives 0:04:45..0:05:15, 100 gives 0:04:45..0:05:10 (the view differs); 8073 s: every step differs. n4 output (chain output in this report's task log) |
| B2-9 Ctrl+Enter over cap silent | still broken | **fixed** | 16:45 range: 600 ms after Ctrl+Enter the tooltip "Clips can be up to 10 minutes. This one is 16:45." is shown, gone after 5 s. Zero-length range shows "The end has to come after the start". b4-regress.txt, b4-s2.txt. (r2-21 as written waits 5 s so it reads empty; it now needs a 600 ms wait.) |

## Streak re-checks

| ID | Streak before | Verdict | Proof |
|---|---|---|---|
| B-1 hint per tool | 2 | fixed | n2-hints: pointer, scissors, select, flag, hand, zoom each say the right thing |
| B-2 over-cap range | 2 | fixed | r2-21 click: "Clips can be up to 10 minutes. This one is 16:40."; r2-11 joined 12:00 |
| B-3 far second section drag | 2 | fixed (partly re-run) | r2-15: s1, reverse-drag s2 before s1, lock gives "2 sections" with fold. The script's third step drags at 3:20:00 on a 2:14:33 video, so + section stays disabled (script step out of range, not a bug) |
| B-6 non-YouTube/channel link | 2 | fixed | r2-02: example.com, channel, playlist, file:// show "That isn't a YouTube video link", stay on the open video; garbage, id only, emoji, javascript: become a Videos filter ("No video matches") |
| B-7 slow open progress | 2 | fixed | r2-06: "Opening…" on the Start screen, then opens; Ctrl+1 mid-open returns to the first video and the open finishes in the background |
| B-8 re-mark In/Out | 2 | fixed | r2-10 (see B3-1) |
| B-9 remove a flag | 2 | fixed | r2-13: 4 flags, remove #2, list and persisted flags both update |
| B-10 transcript word snap | 2 | fixed | r2-08: drag pricing..laughs starts 1:12:07; same-line believe..number 1:12:46..1:12:49 |
| B-11 picked range persists | 2 | fixed | r2-14: relaunch keeps locked section, picked range of both videos, playhead 3000; b4-s2 relaunch keeps picked and flags |
| B-12 held J keeps stepping | 2 | fixed (indirect) | t11/r2-07: J and L step 5 s, K stops, no runaway; not tested with a lost keyup |
| B-13 Ctrl+W / Ctrl+T | 2 | fixed | r2-16: tab count stays 3 for both |
| B2-1, B2-2 (majors) | 2 | fixed | n3-backrows (Back returns to the open video, no stray rows); r2-11 joined cap reason |
| B2-3..B2-8, B2-10 | 1-2 | fixed | r2-10, r2-19 (Undo shown for active and non-active Done), r2-22 (input 226 px), r2-08 (accents 1/1, in-line drag), README.md:78 |
| V18-T-1 (major) | 1 | fixed | t3-focus: drag-scrub at zoom 60, playhead in ten even steps 3789..4263, ruler fixed 0:56:00..1:16:00 |
| V18-T-2 (major) | 1 | fixed | t3-focus: time under pointer 1613, 1615, 1616, 1618 ... |
| V18-T-3, T-4 | 1 | fixed | t7: 0.3 then 0.2 gives 0:26:53..0:40:23; t5: edge pulled past flips and keeps 0:29:11..0:40:23 |
| V18-T-5 built label | 1 | fixed with a caveat | name drawn outside the bar ("Podcast Long") when narrow; but see B4-1 (invisible when stacked) |
| V18-T-7 | 1 | fixed | t10: flag tool on a clip bar drops a flag ([460]) |
| V18-T-8 slider | 1 | fixed | t15: drag to 0.3/0.5/0.8 gives 30/50/80, End 100, Home 0 |
| V18-T-10, T-11, T-12 | 1 | fixed | helpContent.ts:258 "top right"; n1 N11 zoom-out cursor with Alt; t11 Help open: z b leave the tool unchanged; letters in name/search fields do nothing |
| V18-T-13 relaunch loses tool/zoom | by design | unchanged | not re-run |

## User stories (all against the running app)
1. **Inverted mark.** I at 4000, O at 4600, O again at 3000, then Ctrl+B, Ctrl+L, + section, a fresh Select range drag, relaunch. PASS: In kept, reason sentence, nothing banked, + section disabled, drag replaces, relaunch restores (B3-1 fixed).
2. **Two sections on one video, then jump to the other videos.** 10:00 to 15:00, + section, 25:00 to 30:00, Ctrl+2 mark a range and a flag, Ctrl+1, Ctrl+3, Ctrl+Tab and back. PASS: each tab keeps its own picked range, sections and flags; third video empty; no errors.
3. **Ctrl+F from every left tab.** Videos, Markers, Export, History, Help open. PASS (B3-3 fixed).
4. **Esc while dragging a range, and while dragging an edge.** PASS (B3-2 fixed).
5. **Clip button on an over-cap range via Ctrl+Enter.** PASS, reason visible 4 s (B2-9 fixed).
6. **Zero-length range** (I and O on the same second, 20 alternating I/O at one spot). PASS: reason "The end has to come after the start", relaunch keeps it, fresh range afterwards fine.
7. **Flags.** M twice on the same spot gives one flag; a flag 2 s away dedupes into the same second; Markers removal and Trim next flag work (r2-13). PASS. A flag at the exact end (clicking the last pixel) was not stored in one run; I did not isolate whether that is the click or the flag (not filed).
8. **Transcript search edge inputs.** "(", "[a-", "*", ".*", backslash, whitespace, accents, emoji, a 3000-character string, upper case, padded: no errors, plain "No lines match" sentence, counters right; Esc clears. PASS.
9. **Word-level drag, shift-click, keyboard rows.** r2-08/r2-09 PASS.
10. **Empty transcript video.** "No transcript available for this video.", search box disabled, marking still works. Ctrl+F then typing fires tool keys (B4-2). PARTLY.
11. **A day of clip bars.** Eight earlier clips clustered on a 2 h video: stacked, each clickable (playhead lands at each clip's start), Tab reaches all eight; zoom to 80 unstacks. PASS (T-6 residual overlap noted).
12. **Overlapping new clip.** A new range drawn over earlier clips: its name vanishes (B4-1). FAIL (minor).
13. **Bad links and slow open.** Garbage, channel, file://, javascript:, emoji, two pastes of one link, switching away mid-open. PASS.
14. **Loop armed with nothing marked.** Ctrl+L with no range arms Loop silently (button pressed); the next range then pulls every seek outside it back to its start (click at 4000 lands at 998). This is what Loop does and the button shows pressed; recorded as a note, not filed. b4-loop.txt.
15. **Crash-style relaunch with marks in two videos.** PASS (r2-14).

## Findings

### B4-1  A new clip's name is invisible whenever its bar overlaps an earlier clip (the "Story Never" rgba(0,0,0,0) control area F saw)
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Open a video with earlier clips (seed: three used ranges at 969 s, 1009 s, 1049 s on podcast214, 8073 s long). 2. Press D and drag a range over or touching one of them (e.g. 964 s to 1024 s, or a wide 1000 s to 1700 s). 3. Read the built-clip control in the Clips lane and look for its name printed beside it.
- **Expected**: the name of the clip being made is readable (the v18 rule: a narrow bar prints the name outside; CLAUDE.md contrast rules).
- **Actual**: the built bar's control (`button` titled "Podcast Long. Double-click or press Enter to rename") has colour `rgba(0, 0, 0, 0)` and no outside label exists, so the name shows nowhere (the bar is also only 8 px high, even when 117 px wide). Alone and narrow it is fine: transparent control plus the outside label "Podcast Long" (colour fg-dim). This is the lead's observation: the transparent colour is by design for the narrow case (v18, 32765af), and a contrast sweep flags it falsely there; the real defect is the stacked case added by 40263a8 (run 3 fixes), where `outside()` returns null and the control is made transparent at the same time. Rename by double-click still works but the clipper cannot see which clip is being named.
- **Proof**: scripts/B/b4-builtlabel.cjs, proof/B/b4-builtlabel.txt, proof/B/b4-builtlabel-stacked.png. Not reproduced in the ExportUndo fixture itself (no built range there and "Story Never" is not in any fixture); the name was likely a suggested name on a stacked built clip in area F's run.
- **Suspected file**: src/renderer/src/features/player/components/ClipsLane.tsx:200 (`placeOf("built").inside && !stacked("built") ? "text-fg" : "text-transparent focus:text-fg"`) and :120 (`if (pl.inside || stacked(key)) return null;`)

### B4-2  Ctrl+F on a video with no transcript leaves the focus on the tab, so the next typed letters change tools
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Open a video whose transcript is empty (empty.vtt). 2. Press Ctrl+F. 3. Type "hd".
- **Expected**: the clipper who pressed Ctrl+F and types is not changing tools (B3-3's intent); either the search box takes focus or the keys are ignored.
- **Actual**: the search box is disabled, so focus lands on `#panel-tab-transcript`; "h" and "d" then switch the tool to Hand, then Select range.
- **Proof**: scripts/B/b4-nocap.cjs, proof/B/b4-nocap.txt
- **Suspected file**: src/renderer/src/routes/App.tsx (Ctrl+F listener, around line 523)

## Unverified (needs real network/Mac/Windows)
- Real captions with word times, real filmstrip, real player state and real playback while scrubbing, Esc leaving full screen.
- Real yt-dlp error strings for private/removed videos beyond the stubbed ones.
- Real macOS key labels.
- r2-01, r2-03, r2-04, r2-05, r2-12, r2-17, r2-18, r2-20 and the s-series run 1 scripts were not re-run this run (r2-03/04/05 covered in substance by n3-backrows, r2-06, r2-02; r2-18/20 by r2-19): not covered in run 4 as separate runs. The V18-T-13 (relaunch loses tool and zoom) item was not re-run.

## Passed (proved in the running app)
Everything in the run 3 "Passed" list that the re-run scripts cover still holds: tool keys and hints, pointer/drag/scissors/flip behaviour, zoom limits and slider drag, pinch anchoring and drag-scrub at zoom, vertical scroll, Back after failed open, plain error sentences, joined cap reason, Done with Undo, flags, transcript find and drags, per-tab marks across Ctrl+1..9 and Ctrl+Tab, Ctrl+W/T inert. New this run: inverted In/Out handling across Ctrl+B, Ctrl+L, + section and relaunch, Esc cancel of range and edge drags, Ctrl+F from every tab and with drawers, Ctrl+Enter reason, stacked clip bars reachable by click and Tab, zero-length ranges, empty-transcript video, hostile search strings. 0 page errors in every run.
