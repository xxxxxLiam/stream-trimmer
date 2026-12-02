# Canvas structure rules (from Liam's research, 2026-11-24)
Source: Liam's research on Figma, Penpot, Sketch, Miro, GitLab Pajamas, Atlassian, Apple HIG. "(rec)" = the research's own recommendation, not a verified standard.

Pages: 00 Cover, 01 Foundations, 02 Flows, 03 Screens and states, 04 Dialogs and overlays, 05 Keyboard map, 06 Ready for build, 07 Changelog, 08 Archive.
- Cover: name, one-line purpose, owner, last-verified date, matching build, legend (status tags, reading direction, colours), "how to read this" in three plain steps.
- One current end-to-end flow for demos; sub-flows 5 to 10 steps with arrows.
- Screens: one section per screen, named "NN Name", numbered "NN.N" for states. Row of states: Empty, Loading, Error, Success; plus a Full/stress frame at real volume (3,500-line transcript, 40 clips, 12 tabs) (rec). Main layout at minimum, typical and large window sizes, labelled in pixels (rec). Keyboard route note on each.
- Dialogs: one board each; say modal or not and what stays clickable.
- Keyboard map: one row per action.
- Ready for build: signed-off boards only, with matching build version and date.
- Archive: retired boards tagged DEPRECATED, grouped by the screen they replaced.
- One reading rule on the cover: across = states of one view, down = later steps (Sketch), or left to right = fidelity (Penpot). Pick one.
- Status tags in plain text on the section title: DRAFT, IN REVIEW, READY, STALE, DEPRECATED. Never colour alone (rec).
- Per-board header (rec): NN.N Name, status tag, last verified, matches build, one-line purpose in plain words; technical name smaller.
- One fixed gap between frames, a multiple of 8 px (rec). Notes field per board: "implied code change".
- Organise frames late, after direction is agreed. Keep retired work out of active areas.
- Foundations: tokens named by role (global, semantic, component tiers), contrast pairs, spacing on a unit scale, radii, type, icons, grid, components with states.
- Dialogs/auxiliary windows: Apple HIG says avoid critical actions in a bottom bar; sidebars hideable; custom title bars need drag regions (check against our footer and chrome).
