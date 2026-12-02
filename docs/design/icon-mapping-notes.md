# Build icon mapping (Bootstrap Icons 1.11.x, as shipped in the app)
SVGs: /mnt/project-files/design/icons/bootstrap-icons-1.11.3/ (file name = glyph name in kebab-case).
Sizes and colour unchanged: currentColor, same box as before.

| Place | Icon | Bootstrap glyph | Size |
|---|---|---|---|
| Top bar / drawers | Help | question-circle | 16 |
| Top bar / Settings | Settings gear | gear | 16 |
| Settings rows | Settings (sliders) | sliders | 16 |
| Folder | folder | folder | 16 |
| Dropdown chevrons | chevron down / small | chevron-down | 16 / 10 |
| Panel chevron up | chevron-up | chevron-up | 16 |
| Copy | copy | copy | 14-16 |
| Symbol (campaign) | fonts (no omega in the set) | fonts | 16 |
| Channel list | list | list | 16 |
| Row: undo | arrow-counterclockwise | 14 |
| Row: show file | folder2-open | 14 |
| Row: in editor | display | 14 |
| Row: jump to source | arrow-up-right | 14 |
| Search | search | 14/16 |
| Close | x | 12/16 |
| Remove | trash | 14 |
| Make clip | play-fill | 14 |
| Save file | download | 14 |
| More | three-dots | 14/16 |
| Rename | pencil | 14 |
| Open on site | box-arrow-up-right | 14 |
| Check | check2 | 16 |
| Plus | plus | 14 |
| Panels toggle | layout-sidebar-inset | 16 |
| Tool: pointer | cursor | 16 |
| Tool: scissors | scissors | 16 |
| Tool: range | bounding-box | 16 |
| Tool: flag | flag | 16 |
| Tool: hand | hand-index | 16 |
| Tool: zoom | zoom-in | 16 |
| Transport: loop | repeat | 16 |
| Transport: back / forward | arrow-counterclockwise / arrow-clockwise | 18 |
| Transport: play / pause | play-fill / pause-fill | 14 |
| Transport: volume / muted | volume-up / volume-mute | 16 |
| Transport: full screen / exit | fullscreen / fullscreen-exit | 16 |
Unchanged: Clipr mark/lockup, progress rings, Help illustrations.

## Still hand-drawn in the canvas (v127 note); build uses these Bootstrap glyphs
chevron-left / chevron-right (Back, row arrows) → chevron-left / chevron-right; warning → exclamation-triangle; doc → file-earmark-text; shield → shield; upload → upload; refresh → arrow-repeat (arrow-clockwise if no loop wanted); editor-settings tiles → sliders; sort arrows → arrow-down-up / arrow-up / arrow-down; play in Help → play-fill.

## Tool icon changes (Liam, 25 Nov)
- Pointer: Bootstrap cursor, mirrored so it faces up-left.
- Range: distribute-horizontal (two bounds with the part between; Bootstrap has no brackets glyph).
- Hand: Bootstrap has no open hand (only hand-index and thumbs), so the Hand tool keeps the drawn open hand from before the swap.
- Handle widths (app, absolute): rest 4px, hover 6px, pressed 3px (and 90% height), visible bar only.
