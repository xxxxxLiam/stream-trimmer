---
name: design-check-approved-before-drawing
description: Before drawing any design option, grep plans/workspace-decisions.md and decisions-current.md for that element; never re-ask something Liam already approved
metadata:
  type: feedback
  modified: 2026-11-24T17:26:19.435Z
---

Liam (2026-11-24, 19:25 SAST): "I already approved this component. Before you send me stuff, look at what I've already approved. Why are you sending me this again? And a completely different design altogether."

What happened: the Design thread re-asked full-screen preview (already approved as A, workspace-decisions.md "Preview full screen") with new options, and overwrote the approved sheet design/options/workspace-fullscreen.png. History row and Markers had also been decided earlier and were re-asked.

**Why:** "Not yet redrawn on the canvas" does NOT mean "undecided". Re-asking wastes his time and new designs contradict his approvals.

**How to apply:**
- Before drawing any element, grep /mnt/project-files/plans/workspace-decisions.md, decisions-current.md and flow-*-decisions.md for its name and synonyms. If an approval exists, redraw exactly that (for the canvas, via a helper), never new options.
- Only ask about the genuinely open part, and quote the approved parts as fixed.
- Never overwrite an existing file in design/options/; check `ls` first and use a new name.
Related: [[design-procedure-every-screen]], [[design-parallel-helpers]].
