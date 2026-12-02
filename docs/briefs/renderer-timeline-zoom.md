# Brief for Renderer: timeline zoom feel (FINAL)

Plan and audit: docs/plans/timeline-zoom-plan.md. Sheet: design/options/timeline-zoom-feel.png.
Picks: control = A (Liam, 29 Nov 05:33 UTC) · Cmd +/− = timeline (Liam, 29 Nov 05:33 UTC).

## Build (src/renderer/src/features/player + modules/layout/hooks/useToolState.ts)
1. Log scale: replace spanFor/zoomForSpan's quadratic with an even ratio per unit between Fit and the closest zoom (about 3 s across the lane). Keep the 0..100 store value so the slider's thumb position = log position.
2. Remove the past-Fit range (ZOOM_MIN → 0). Fix the tests and windowFor left-alignment that depended on it.
3. Pinch / Ctrl or Cmd + wheel (laneTools.wheelAction): trackpad → factor 2^(−deltaY/100) per event, summed per animation frame (rAF), applied at the pointer with focusForAnchor. Mouse wheel notch (deltaMode 1, or integer |deltaY| ≥ 50) → one ×1.25 step, eased. Tune the 100 divisor on the real Mac (mac-test-list).
4. Easing: buttons (×1.5), slider keys, zoom tool click (×2, Alt ×0.5), wheel notch, Fit and slider click animate the window over 150 ms ease-out (one rAF tween in a useTimelineEffects/useZoomTween; a new target mid-tween continues from the current value). Pinch and slider drag follow directly with no tween. Respect prefers-reduced-motion (jump).
5. Anchor: − + and keys zoom on the playhead when it is in view, else the view centre.
6. Cmd/Ctrl + = and − zoom the timeline (×1.5 on the playhead), Shift+Z = Fit; take CommandOrControl+Plus and zoomOut off the View menu's app zoom (keep Actual Size and the menu items without these accelerators). Not while a text field has focus. Update helpContent zoom entry and the keyboard help.
7. Keep: transcript lane switch from #322 (check it still flips at the right zoom), joined-clip fold (zoom ≤ 0 → fold), scrubber C brighter part.

## Tests (each must fail with the fix reverted)
- A pinch of 30 events with deltaY 3 moves the span by less than ×2.5 (today it crosses the range).
- Equal +/− steps: span ratio between consecutive presses is constant at Fit and near the closest zoom.
- Zoom never goes past Fit; the closest zoom shows ≤ 4 s.
- Pinch keeps the time under the pointer; + keeps the playhead's x.
- Cmd + zooms the timeline, not webContents zoom.

## Not verified here
Real trackpad feel on macOS: add "pinch feels proportional, ± steps even" to docs/plans/mac-test-list.md.
