---
name: storage-efficiency-plan
description: 29 Nov storage audit findings (ffmpeg-static dup 77MB, pot-provider prune, temp resume cap card) and who owns each item
metadata:
  type: project
  modified: 2026-11-29T05:30:14.626Z
---
Plan: /mnt/project-files/plans/storage-efficiency-plan.md (Planning, 29 Nov 2026, measured on the real 20.0.6 AppImage).
Briefed: Engine "Transcript, names, dubs, handoff" items 1,3,4,5 (ffmpeg-static dup, pot-provider prune, per-launch Chromium cache, compact settings.json); Renderer integrator item 6 (orphan markerMemory/videoActivity).
Item 2 DECIDED (Liam, 29 Nov, in words after the card): delete ytclip- leftovers after 1 day unused, hourly sweep, no cap; sent to Engine.
canvas in pot-provider: remove only after a Mac token test passes without it.
**Why:** Liam wants less disk use with zero capability loss.
**How to apply:** new storage asks go to this plan; don't re-audit.
