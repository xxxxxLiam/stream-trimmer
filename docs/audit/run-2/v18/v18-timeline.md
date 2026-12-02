# V18 timeline audit (helper v18-timeline)

Build: v18.0.0 = main fbc1499, packaged-shape app under xvfb, real ffmpeg/deno, stub yt-dlp, fake YouTube player (`fakeYT.js`), so playhead time is read from the fake player and the preview time readout. Not verified against real YouTube (no real playback). Fixtures: 8073 s (2:14:33) and 600 s (10:00). Scripts: `run-2/v18/scripts/v18-timeline/` (t0..t15, run with `bash run.sh tN-*.cjs`). Proof text: `run-2/v18/proof/v18-timeline/`; screenshots in `/tmp/claude-0/audit/out-T/<label>/`.

Promises checked (from PR/commit text): #120 pointer moves/scrubs playhead, scissors click-click, Select range drag, wheel pans, pinch/zoom tool, cursor per tool, outline wraps filmstrip, names use free space, tools work anywhere in the timeline, taller timeline grows the Source strip, A/B/D/F/H/Z keys; #126 Select range on D, S free; #128 short timeline scrolls tracks under a sticky ruler with a keyboard route; #105 (Composite parity: Clip and + section live while making, Fit tick; the "Clip clears In/Out" text is not in that merge, not tested here).

## Findings

| ID | Severity | One line | Proof |
|---|---|---|---|
| V18-T-1 | major | At any zoom set with + / − / slider / keys (no pointer focus) the view re-centres on the playhead on every move, so a drag-scrub oscillates and ends nowhere near the pointer (30% to 70% of lane should reach ~4103 s; playhead went 3814,3752,3711,3690,3690,3711...4000) and every click shifts the ruler under the pointer | proof/t3-focus.txt (a); t2-zoom-scrub-8073.txt (per-click window drift) |
| V18-T-2 | major | Ctrl+wheel / pinch zoom is not anchored on the pointer: it re-centres on the time under the pointer then drifts each step (pointer at 1613 s, 6 steps later the time under it is 158 s), so you cannot pinch into a spot | proof/t3-focus.txt (b) |
| V18-T-3 | minor | Scissors: second click earlier than the first wipes the range (start+end both blank) instead of making start..end "whichever side" | proof/t7-scissors.txt (0.3 then 0.2 gives "— — —") |
| V18-T-4 | minor | Select range: dragging an edge past the other edge clears the range entirely (same cause as T-3: setRange calls setStartFromSeconds then setEndFromSeconds with stale text) | proof/t5-edgecross.txt |
| V18-T-5 | minor | The clip being built (name field) never uses free space: on a 2h video a 45 s clip is an 18 px bar showing "P"; the "names use free space" rule covers made/waiting clips only | proof/t10-labels-8073.txt; out-T/t10-8073/02-built-narrow.png |
| V18-T-6 | minor | Neighbouring made clips (within ~2 min of a 2h video) stack as overlapping 18 px bars and their outside labels print over each other (ACM-…-03/-04 unreadable) | out-T/t10-8073/01-labels-zoom0.png; proof/t10-labels-8073.txt |
| V18-T-7 | minor | Flag, Range and Scissors do nothing when the press lands on a made/waiting clip bar (buttons are skipped), against "tools usable anywhere in the timeline" | proof/t10-labels-8073.txt (flag click on bar: flags unchanged) |
| V18-T-8 | minor | Zoom slider is press-only: dragging the thumb does not zoom, and the track is 3 px high | proof/t15-slider.txt |
| V18-T-9 | polish | Zoom 70..100 (10-min) and 90..100 (2h) all show the same 30 s window: the top of the slider is dead | proof/t2-zoom-scrub-600.txt (zoom 70-100 identical ruler) |
| V18-T-10 | polish | Help "How do I zoom the timeline?" says "− and + at the bottom right"; they are at the top right of the timeline | helpContent.ts:258; out-T/t0/01-initial.png |
| V18-T-11 | polish | Zoom tool cursor stays zoom-in while Alt is held (Alt-click zooms out) | proof/t6-tools2.txt |
| V18-T-12 | polish | Letter keys still switch tools / drop a flag while the Help drawer is open and focus is not in a field (z, b changed the tool behind it) | proof/t11-keys.txt (last line) |
| V18-T-13 | polish | Relaunch keeps the range, flags and playhead but not tool or zoom (resets to Pointer, view re-fits the range); fine if intended | proof/t13-relaunch.txt |

No page errors in any run.

## Passed (with proof)

- Tool keys A B D F H Z (upper and lower case) pick Pointer, Scissors, Select range, Flag, Hand, Zoom; S does nothing; Ctrl/Alt/Shift/Meta combos do nothing; tooltips read "Select range (D)" etc.; the Help list "A B D / F H Z" matches (t1, t11).
- Cursor per tool, the same over ruler, Source, Clips and the empty space under the tracks: default, crosshair, col-resize, cell, grab, zoom-in (t1).
- Keys in text fields do not fire: search box and clip-name input typed "abdfhzm" gave no tool change and no flag (t1, t11).
- Scrub accuracy: with the view fixed, pointer clicks land within 1 s (rounding) of the ruler's time at all 11 zoom steps, 8073 s and 600 s; the preview time readout matches the fake player (t2).
- Range tool and D: drag, right-to-left drag, 2 px drag ignored, drag past either lane end clamps to 0 / duration, edge resize, readouts equal ruler times at zoom 0, 60, 100 (t4, t8). Fit frames the range (66%).
- Zoom limits: 0 and 100 hold under 12 clicks; ctrl+wheel steps capped at 20; slider keys Home/End/arrows work (t2, t15). Zoom tool click zooms in around the click, Alt-click out (t6).
- Hand pans, clamps at both ends, does nothing at zoom 0; shift+wheel and deltaX pan (t3, t6).
- Vertical scroll (#128): at the minimum timeline the tracks scroll by wheel, arrows, PageUp/Down, Home/End, the ruler stays put, Tab reaches "Timeline tracks" with a focus ring, B still works with it focused, clicks while scrolled map correctly (t9). A taller timeline grows only the Source strip (44 to 278 px) (t9, t14).
- Window resize 1000x640, 900x560, 1400x860: lane width and ticks follow, click maps correctly (t9).
- Selection border wraps the strip with glow; at range start/end it overshoots the lane by 3 px (visible only on the label side, cosmetic) (t14).

## User stories

1. As Sam, I press D and drag across a 40-second moment in a 2-hour podcast; the IN/OUT/length readout equals the ruler times. Pass (t4).
2. I mark the same moment with the Scissors: click start, click end. Pass when end is after start (t7); FAIL when I click the end first (T-3).
3. I zoom in with + to find the exact word, then drag the playhead along; the playhead races back and forth and the view slides. FAIL (T-1).
4. I pinch on my trackpad over the 26-minute mark; I land at 2:38. FAIL (T-2).
5. I move the start edge of my range 40 px left, then pull the end edge past the start to flip it; the whole range disappears. FAIL (T-4); the first half passes.
6. I type a clip name containing letters a, d, b, m; no tool changes, no flag is dropped. Pass (t11).
7. I resize the timeline down to its minimum; the tracks scroll with wheel and keyboard under a stationary ruler. Pass (t9).
8. I make the window smaller and bigger; scrub still hits the time shown. Pass (t9).
9. I made seven clips in one stretch of a 2h video and look at the Clips lane at Fit: bars overlap and names collide; the clip I am building shows "P". FAIL (T-5, T-6).
10. I use the Flag tool on the Clips lane (flag lands), but on top of a made clip nothing happens. Partial (T-7).
11. I open Help, read the shortcuts (matches the keys), then follow the zoom answer to "bottom right". Keys pass, answer text FAIL (T-10).
12. I quit with a range, a flag and Hand selected and relaunch: range and flag are back, the tool is Pointer, view re-fitted to the range. Pass with note (T-13).
13. On a 10-minute video I slide to the far right of the zoom slider; nothing more happens past 70%. Polish (T-9).
