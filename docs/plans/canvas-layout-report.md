# Canvas layout report (2026-11-24)
Only canvas.json positions changed (backup: /tmp/w/canvas.before-tidy.json). No w/h/title/.dc.html changes; Main h untouched.

Gaps chosen (all pages): horizontal 80, vertical 360 (board bottom to next row top). Section titles sit 160 above their row, x=0.

Moved (x,y,w,h):
- Export.dc.html (03.2.5): x 5560 -> 4040 (was 1600 gap after 03.2.3; now 80). y 1920, 920x926.
- WorkspaceAtVolume.dc.html (archive, 03.2.4): x 4400 -> 4280 (gap 200 -> 80). y 160, 1440x1360.
- Note t11 "Foundation": y -300 -> -160. Note t9 "09 Critique": y -300 -> -160 (same 160 title distance as other pages).

Already tidy, unchanged: flows, dialogs, keyboard, cover, changelog, rest of screens/archive/foundation.
Verified by script (/tmp/w/tidy.py check): zero overlaps (notes counted as 240x100), every row top-aligned, gaps {80} horizontal and {360} vertical on every page, numbering left-to-right/top-to-bottom matches NN.N, retired boards only on Archive.

Not tidied: Main (7366 tall) shares a row with 03.2.2, 03.2.3, 03.2.5, so those sit far shorter than it; its h is owned by another helper, so the 360 gap below it (y 9646) may need recomputing if h changes. Note heights are unknown (assumed 100). The Foundation page's Palette board (01.5) is named as a Foundation item but still marked old palette; left as is. Pages Ready and Unsorted are empty.
