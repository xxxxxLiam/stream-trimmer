# Verify V18-T-1 / V18-T-2 on v18.0.0 (fbc1499)

Own script: scripts/verify-v18-T/vt.cjs. Real mouse (click, down/move/up) and real Ctrl+wheel (keyboard.down Control + mouse.wheel). Fixtures: 4 h (14400 s) and 2 h 14 m (8073 s). Fake player, so not verified against real YouTube. Proof: proof/verify-v18-T/vt14400.txt, vt8073.txt, screenshots under /tmp/claude-0/audit/out-verT/.

| ID | Verdict | Severity | Root cause |
|---|---|---|---|
| V18-T-1 | CONFIRMED | major | features/player/hooks/useTimelineController.ts:66 `windowFor(duration, zoom, s.focus ?? playhead)`; focus stays null after +/-/slider/keys (only wheel, zoom-tool click, hand pan, Fit set it), so the window is re-centred on the playhead on every move (windowFor, utils/timelineAxis.ts:34). |
| V18-T-2 | CONFIRMED | major | useTimelineController.ts:210-212 `s.setFocus(at); tools.zoomBy(...)` centres the window on the pointer time instead of keeping that time under the pointer (needs focus = at + (centre - at) * newSpan/oldSpan, or an anchored start). Same windowFor centring at timelineAxis.ts:34. |

## T-1 evidence (zoom 60 via six + clicks, then Pointer tool)
- 4 h: ruler 1:54:00..2:06:00. A single click at 30% (ruler said 7016 s) moved the ruler to 1:50:00..2:04:00. Drag 30% to 70% (pointer time 7016 s to 7384 s): playhead went 6685, 6574, 6500, 6463, 6463, 6500, 6574, 6685, 6832, 7016 and ended at 7016, the drag's start time, not 7384. The ruler slid 1:44..1:58, 1:42..1:54, then back to 1:50..2:04.
- 2 h 14 m: same shape. Playhead 3748, 3686, 3645, 3624, 3624, 3645, 3686, 3748, 3831, 3934, final 3934, against an intended 3934 to 4140.
- Control: at zoom 0 (after Fit, focus set) the same drag tracks the pointer linearly (4322 to 10078, ten even steps), so the fault is the zoomed, focus-less state.
- Effect: the clipper cannot scrub to a moment after zooming with the buttons; every click also shifts the ruler under the pointer.

## T-2 evidence (zoom 0, pointer fixed at 20%, six to eight real Ctrl+wheel steps)
- 4 h: time under pointer 2878 s before; after each step 1473, 622, 347, 314, 305, 296, 287, 278.
- 2 h 14 m: 1613 s before; after each step 826, 348, 195, 176, 167, 158, 149, 140 (matches the reporter's 1613 to 158).
- Even at max zoom (100), each further step moves the time under the pointer by 9 s, so it never settles. A second pointer at 80% drifts the other way (+9 s per step: 296, 305, 314, 323, 332).
- Effect: pinch-zoom cannot be aimed at a spot; the moment is lost within two steps.

No page errors in either run. Product code unchanged.
