---
name: canvas-one-board-per-state
description: Canvas layout rule from Liam's research: every state is its own board in the screen's row; never stack states into one tall board
metadata:
  type: feedback
  modified: 2026-11-24T18:55:08.730Z
---

Liam (2026-11-24, 20:46 SAST): "Why is there one long board in the screens page? If it's different states, why don't you just put the different states as different boards instead?"

**Why:** his canvas-structure research (pages 00–08, rows = states of one screen, down = later steps, one fixed 80px gap, status word in every title) says one board per state. The old 11,460px Main board broke it; it was split into 03.2.1–03.2.19 (build_main.py split mode) and archived.

**How to apply:** each state or step = its own 1440-wide board at 1:1, titled "NN.N Name · STATUS · checked <date>". Re-lay the canvas with /mnt/project-files/design/src/sheets/relayout.py (title overrides in a titles_extra.json). Also: when Liam wants several designs at once, run them as parallel helpers and send all cards together (Liam, 20:47: "parallel outputs … so I can just approve all of them at the same time"). Related: [[design-parallel-helpers]], [[design-procedure-every-screen]].
