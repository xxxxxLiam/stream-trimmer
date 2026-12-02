# Timeline zoom: audit and plan (Planning, 29 Nov 2026)

Liam: "the zoom in and out of the timeline is very weird to use"; "if I slightly move, it zooms out completely. Smooth, ease it."
Code read on rebuild/canvas @ 297e341 (after #322). Options sheet: design/options/timeline-zoom-feel.png (src design/options/src/timeline-zoom-feel.py).

## How zoom works today
- Controls (tools row, right): − (zoomBy -10), 96px slider (ZOOM_MIN -25 to 100, linear thumb), + (zoomBy +10), Fit. Slider keys: arrows ±10 (Shift ±25), Home/End. Zoom tool Z: click +20, Alt-click −20.
- Pinch / Ctrl or Cmd + scroll (laneTools.wheelAction): amount = −deltaY × 1.5, capped at ±20 **per event**, no accumulation per frame. A trackpad pinch fires dozens of events a second, so a small pinch adds 60–100+ units: the whole range is 125. **This is the "slight move zooms out completely" bug.**
- Scale (timelineAxis.spanFor): span = 30 s + (fit − 30 s)(1 − z/100)². Not even steps: one +10 press is ×1.23 near Fit and ×2.65 near the closest zoom (one hour video). The slider's thumb position does not match how close you are.
- No easing: every change jumps in one frame.
- Anchor: pinch and Ctrl+scroll keep the time under the pointer (good). Buttons, slider and keys keep the view's centre, not the playhead.
- Past Fit (0 to −25) the video shrinks to a third of the lane, left aligned. Never approved (decisions-current line 101 "CHANGED BY CLAUDE, not yet re-approved"). A pinch out lands there easily.
- Closest zoom is 30 s across the lane, about 1.3 px per frame: frames cannot be reached, although workspace-decisions (Snap line, timeline header line) says "the slider keeps working down to frames".
- Keys: no timeline zoom keys. Cmd/Ctrl + and − zoom the whole app UI (appMenu.ts View menu), so a Final Cut habit shrinks the whole window instead.
- Plain two-finger vertical scroll does nothing on the timeline; sideways or Shift pans.
- Transcript lane (#322) switches to time-aligned lines once a line is wider than its tile; even steps make that switch predictable instead of sudden.

## The fix for the feel (all options)
1. Even steps: zoom is a log scale (each unit the same ratio). − + and keys ×1.5; zoom tool click ×2.
2. Pinch proportional: factor = 2^(−deltaY/100) per event, events summed per animation frame; a comfortable pinch ≈ ×2. Mouse wheel notch (deltaMode line, or |deltaY| ≥ 50 integer) = one ×1.25 step.
3. Ease: discrete changes (buttons, keys, notch, zoom tool, slider click, Fit) animate the window over 150 ms ease-out; a pinch follows the fingers directly with no lag.
4. Anchor: pinch and Ctrl+scroll at the pointer; − + and keys on the playhead when it is in view, else the centre.
5. Stops at Fit. Remove the past-Fit zoom-out range.
6. Closest zoom ≈ 3 s across the lane (frames reachable), matching the approved "down to frames" line.

## Element audit (Kept / Dropped)
- Kept: − and + (one press, predictable); Fit (one press back to the whole video or range, used 50× a session); pinch at pointer (Mac editors' habit); slider in A (approved 25 Nov row).
- Dropped: zoom past Fit (no job: nothing to see in empty space, and it is where a stray pinch lands); uneven quadratic steps (they are the awkwardness); 20-units-per-event pinch cap (the jump bug); the 30 s floor (blocks frame trims the Snap decision promised).
- Not touched: Zoom tool Z (approved six tools; audit flagged it, separate question), Scrubber C brighter zoomed part (only changes in option C).

## Mentors
- TG-0060 consistency builds trust: zoom the way Final Cut and every editor do (even steps, pinch at the pointer).
- TG-0319 remove micro-friction / TG-0397 remove decisions that add no value: no new controls in A, the fix is underneath.
- TG-0385 reveal complexity only when needed: no readout or extra row unless it earns it (B, C).
- Alex Hormozi 29: overwhelm drives people away; one predictable control beats several.
- School of Hard Knocks 5165: obsess over the small screeching-chair details a user hits every minute; 5185 execution beats the idea.
- Vusi 4277: seek unfiltered truth from the front line: Liam's own hands on the trackpad are the test, so the build ships a dev setting to tune the pinch rate on his Mac.

## Options
A (recommended) keep − slider + Fit, fix the feel. B swap the slider for a "4 min" readout. C zoom from the preview scrubber's zoomed part (grab ends), tools row keeps Fit.
