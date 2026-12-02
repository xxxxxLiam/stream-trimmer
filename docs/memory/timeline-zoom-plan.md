---
name: timeline-zoom-plan
description: Timeline zoom feel audit (29 Nov 2026): pinch jump bug, uneven quadratic steps, past-Fit range; options sheet and draft Renderer brief
metadata:
  type: project
---

On 29 Nov 2026 Liam said the timeline zoom is awkward, and that a small pinch zooms out completely. The cause is in code: wheelAction gives up to ±20 per wheel event (there are dozens per pinch), and spanFor's steps are quadratic, so they aren't even. Neither was ever approved: the past-Fit range and the 30 s closest zoom.

Plan: /mnt/project-files/plans/timeline-zoom-plan.md. Sheet: design/options/timeline-zoom-feel.png. Draft brief: briefs/renderer-timeline-zoom.md.
Control PICKED A (keep − slider + Fit, 29 Nov 05:33 UTC). Cmd +/− PICKED: zoom the timeline, Shift+Z Fit. Brief final, handed to Renderer.

**Why:** Liam's direct complaint. Every option gets the same fix for how it feels.
**How to apply:** once Liam picks, log it in workspace-decisions.md, finish the brief, and hand it to Renderer. See [[clipr-user-profile]].
