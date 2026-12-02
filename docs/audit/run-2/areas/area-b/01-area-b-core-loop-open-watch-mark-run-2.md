# Area B (core loop: open, watch, mark): run 2

Branch `rebuild/canvas` at `150c05f`. Helper B. No product code changed.

## Scope covered
Inventory 3.B plus section 5 (core loop): opening videos (paste, Videos list, scheme-less links, bad links, slow and failed opens with Try again and Back), preview and keys (Space on focused controls, J/K/L, shuttle stop on blur, loop, speed, full screen), timeline (range cap message, In/Out rules, drag axis on joined sections, hint per tool, flags including removal, Trim next flag), transcript (word snapping, shift-extend, find-in-page), markers, per-video state, Done and reopen, picked In/Out across switch and relaunch. Also the 10-minute cap and the README claim.

## How I ran it
Worktree `/home/user/audit-wt/area-B` at 150c05f, fresh stub root `/tmp/claude-0/audit/stub-B` linked as `node_modules/electron/dist/resources/bin`, real ffmpeg, fake yt-dlp and `fakeYT.js`. One app at a time under `xvfb-run`, each in a `finally` close. Scripts: `/mnt/project-files/audit/run-2/scripts/B/` (run 1 scripts copied and re-run; new `r2-*.cjs`; `vlib.cjs` takes a `fixtureName`). Run from the worktree with `PATH=/tmp/claude-0/realbin:$PATH`. About 1 in 3 launches needs the helper's built-in retry (machine shared by seven helpers).

## Run 1 findings

| ID | Run 1 | Run 2 | Evidence |
|---|---|---|---|
| B-1 hint vs default scissors | minor | **fixed.** The hint is per tool: scissors says "Click to set the start, click again for the end", pointer says "Drag on the timeline". Flag, Hand and Zoom still say "Drag" (B2-8, polish) | r2-17, proof/B/B2-hint-scissors.png, B2-hint-pointer.png |
| B-2 range over 10 min silent | major/minor | **fixed for a single range.** The range stays, Ice length shows, Clip is dimmed and its hover/focus reason is "Clips can be up to 10 minutes. This one is 16:40." Gap: a joined total over the cap (B2-2) | r2-01, r2-10, B2-overcap-16m.png |
| B-3 drag on joined sections folds mid-drag | major | **fixed.** Section 2 of 45 s dragged at 3:20:00 on a 4h15 video gives total 1:45 (was 1:02); reverse drag before section 1 also correct | v-fold.cjs, r2-15, B-3-after-release.png |
| B-4 raw yt-dlp text and exitCode=1 | major | **partly fixed.** Plain sentences now (private, offline, unavailable, bot check, age, members, live, unknown) and Try again works (stub fixed, Try again opens the video). But the Back link is broken and failed links stay as "New tab" rows (B2-1) | r2-03, r2-04, r2-05 |
| B-5 scheme-less link becomes a pill | minor | **fixed** for m., music., www., bare youtube.com and youtu.be, shorts, embed. The 0 px input squeeze remains for a long text pill (B2-5) | r2-02 |
| B-6 bad link strands on Start | minor | **fixed.** example.com, channel, playlist, file:// say "That isn't a YouTube video link" in place; the open video stays | r2-02 |
| B-7 slow open bare | minor | **fixed.** "Opening…" shows. The whole window is still the Start-style screen for the wait (no Cancel) | r2-06 |
| B-8 re-mark In/Out clamps to 1 s | minor | **fixed** (rule changed: an In at or past Out starts a fresh range). Side effects in B2-3 | r2-10 |
| B-9 no flag removal | minor | **fixed.** Hover or focus on a Markers row shows Remove flag; Delete key also. No undo for it | r2-13, B2-flag-remove-hover.png |
| B-10 transcript drag line-snapped | polish | **fixed.** Drag from "pricing" (line 1) to "laughs" (line 3) gives In 1:12:07 = word start 4327.5, Out = word end rounded up. One gap: a drag inside one line (B2-6) | r2-08, r2-09 |
| B-11 picked In/Out lost on relaunch | minor | **fixed.** Per-video picked range persists across video switch and relaunch (tab record `picked`). Playhead after relaunch unverified (fixture forces the start) | r2-14 |
| B-12 shuttle keeps stepping on lost keyup | polish | **fixed.** Blur stops it (t 4320 stays 4320) | s8.cjs |
| B-13 Ctrl+W / Ctrl+T browser-tab chords | minor | **fixed.** Ctrl+W and Ctrl+T do nothing, tab count unchanged. Ctrl+1..9, Tab, PageUp/Down still move between videos | r2-16 |

Counts: 11 fixed, 2 partly fixed (B-4, B-5), 0 still broken, 0 regressed.

## User stories

1. **Paste then open (morning).** Paste a watch link, youtu.be with `?si=`, then m., music., www., bare, shorts, embed. All open, tabs stored with a full https URL, same video pasted twice opens one row. PASS.
2. **Clipper pastes junk.** example.com, channel, playlist-only, file://, javascript:, emoji, bare id, short id. In-place sentence for link-shaped input, pill for plain text; open video stays. PASS (except the text-with-a-link case, B2-5).
3. **Offline or private link.** Private, DNS failure, removed, bot check, age, members, live, unknown error. Each shows a plain sentence and Try again. Try again after the stub is fixed opens the video. PASS for the sentences. FAIL for the Back link (B2-1).
4. **Second failure in a row.** Two failed pastes, then Back. Lands on the wrong video, then loops. FAIL (B2-1).
5. **Slow open.** 7 s stub. "Opening…" shows, Ctrl+1 away mid-open leaves the old video, the new row appears when done. PASS.
6. **Keys while watching.** Space on body, K, Space on Speed (rate changes, play state unchanged), Space on Play (one toggle), Space on tool button and dimmed Clip (no play), typing "i o m j k l" in the Videos search (no marks, no play). PASS. Esc leaving full screen is native; the CDP key does not exit it here (unverified).
7. **Mark a part.** Scissors click-click, pointer drag, I/O keys, edge grab, reversed I/O. Works. In-only and O-first states are confusing (B2-3). PARTLY.
8. **A long range.** 16:40 drag, 33:20 by keys, exactly 10:00, 10:01. Message present on Clip hover. Joined total of 12:00 gets through to a wrong error (B2-2). FAIL for joined.
9. **Joined sections far apart.** 4h15 video: lock 1:00, drag 0:45 at 3:20:00, drag before the first, fold opens. PASS.
10. **Flags.** M x4, remove one, flag tool twice at the same spot (one flag), Trim next flag x3 and N, "Both have a range" with Join appears. PASS.
11. **Transcript.** Word-timed captions with 7 lines (incl. Café, İstanbul, naïve). Word snap, reverse drag, shift-click and Shift+Enter extend, find with next/prev/Enter/Shift+Enter, wrap, cross-line phrase, regex and html characters (no error), emoji. PASS except B2-6 and B2-7.
12. **Done and reopen.** Done on a non-active video shows "Moved ... Undo". Done on the open video shows no Undo; reopening from the Done fold keeps In/Out and flag. PARTLY (B2-4).
13. **Relaunch.** I/O, M, +section, switch video and back, quit, relaunch: picked range and flags per video intact. PASS.
14. **Keyboard hygiene.** Ctrl+W, Ctrl+T, Shift+N (next video opens), Esc during scissors. PASS.

