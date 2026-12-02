# Area C, run 2: making clips, Export bank, History, import

Build `150c05f` (`rebuild/canvas`), worktree `/home/user/audit-wt/area-C`. No product code changed.

## Scope covered
Inventory 3.C plus section 5 "Making clips": Clip button and Ctrl+Enter, dimmed reason, destination menu; name = file = Export row = History = project (lane rename); extra-seconds padding (ffprobe on every output); Undo (Original + ES, both paths); serial queue and "Stop making it" (X and Esc); failure causes (offline, 403, bot check, unavailable, private, full folder, unusable folder) and their buttons; end-card buttons; Export "+" menu ("Add to Export": Import moments, Add a moment); the import sheet (paste, drop .csv, Copy format, flagged rows, Bank); History (days, midnight, pills, missing file). Races and interruptions: double press, clip while making (both directions), cancel mid-download, quit (graceful and SIGKILL) mid-download and relaunch.

## How I ran it
Real packaged-shape app under xvfb, one instance at a time. Real ffmpeg/ffprobe/deno. Private stub root `/tmp/claude-0/audit/stub-C` (built fresh; yt-dlp is run 1's `--download-sections` stub, plus a 2 h `big.mp4` so sections are really cut; each request logged to `calls.log`). Bin dir symlinked into the worktree's private electron. A 300 KB tmpfs (own mount, unmounted afterwards) gave a real ENOSPC. The native folder picker was replaced in main with `dialog.showOpenDialog = ...` through `app.evaluate`. Scripts: `/mnt/project-files/audit/run-2/scripts/C/` (run from the worktree: `PATH=/tmp/claude-0/realbin:$PATH xvfb-run -a --server-args="-screen 0 1440x900x24" node <script>`); the first group are run 1's verify scripts with paths updated. Output: `proof/C/`. yt-dlp is a stub, so everything is "not verified against real YouTube".

## Run 1 findings

| ID | Verdict | Evidence (run 2) |
|---|---|---|
| C-1 name never reaches file/row/project, no rename | **Fixed** (two leftovers: C2-7, C2-13) | `v1-name.cjs`: lane label `Story Never` is a button, double-click opens an input, file/row/History all `Story Never`. `s1-clip.cjs`: rename `Hot Pick` -> `Hot Pick.mp4`; repeat -> `Hot Pick 2` |
| C-2 offline name suggestions lost with >4 videos; fallback not two words | **Partly fixed**: eviction fixed (7 tabs open, `Story Never` still suggested); fallback still `Podcast 214 1` | `n2-names-tabs.cjs`, C2-7 |
| C-3 Extra seconds has no effect | **Fixed** | `v3-extra-seconds.cjs`: x2 asks `*4398-4417`, file 19.000 s (was 15); joined 43.128 s; `p1-padding.cjs`: clamps at 0 and at the video end, touching sections merge, decimals round outward, all ffprobe-exact |
| C-4 Copy-format sheet paste does nothing | **Fixed** (a sheet with no video column still ignored by global paste: C2-11) | `v4-sheet-paste.test.ts` 4/4 pass; `v4-sheet-paste-app.cjs` steps 1-4 open the drawer with 2 moments; menu route and CSV drop in `i1`, `i2` |
| C-5 Undo after Original + ES leaves one file | **Partly fixed**: Export-row path fully fixed; Clip-button path leaves the moment cut (C2-4) | `v5-undo-dub.cjs`: both files to Trash, History empty, used range gone, b1 back to banked. `u1-undo.cjs` |
| C-6 full/unwritable folder reported as YouTube stopped, no Change folder | **Partly fixed**: right sentence and button now; button is a dead end for a campaign with its own folder, and the clip is downloaded again (C2-6) | `v6-folder-fail.cjs` (ENOTDIR and real ENOSPC), `d1`, `d2` |
| C-7 stalled clip cannot be cancelled | **Fixed** | `c1-cancel.cjs`: X and Esc both put the moment back to Waiting with no notice, no file, no History entry, yt-dlp killed; with B queued, Stop on A starts B; Clip-button cut keeps its range; remake works |
| C-8 offline says YouTube stopped, never escalates | **Still broken** | C2-5 |
| C-9 end-card buttons do nothing | **Fixed** | `e1-endcard.cjs`, `e2`: "Open the bank" brings Export forward (even from History) and focuses its tab; "Open a video" focuses Videos |
| C-10 destination menu cannot open while dimmed | **Fixed** | `m2-dest.cjs` |
| C-11 destination menu keyboard route | **Fixed** | `m2-dest.cjs`: focus moves to the ticked item, arrows/End, Esc returns to the arrow, Enter on the arrow opens |
| C-12 Make while another clip is making | **Partly fixed**: bank-to-bank queue works, each with its own Undo; Clip button vs bank Make still overlaps (C2-9), Making row can carry the wrong name (C2-8) | `v9-v12-spot.cjs c12`, `r1-race.cjs` |
| C-13 Import accepts forbidden names | **Fixed** | `i1-import.cjs`: emoji, `/ : * ?`, 4 words, duplicates, bank duplicates all flagged |
| C-14 Clip over a waiting moment leaves it Waiting | **Fixed** (moment goes to cut); Undo of it: C2-4 | `u1-undo.cjs` |
| C-15 `CON` saved as `CON.mp4` | **Fixed** by the two-word rule (`CON` refused) | `s1-clip.cjs` |

Totals: 10 fixed, 4 partly fixed, 1 still broken, 0 regressed.

## User stories
1. **Morning clip, padded** (mark 20:00-20:45, extra 2 s, Ctrl+Enter): file 49.000 s, one Undo ring, "1 of 6 today". PASS.
2. **Rename on the lane** to `Hot Pick`, then 10 bad names (1 word, 3 words, emoji, `/`, blank, 80-char word, apostrophe, leading hyphen): clear errors, valid ones accepted, file = row = History. PASS (S2 in `s1-clip.cjs`). Falls short only where the lane shows an unusable fallback (C2-7).
3. **Same name twice**: `Hot Pick 2`. A file of that name already on disk (not in History): kept safe, new one saved as ` 2`. PASS with C2-13.
4. **Double press** Clip then Ctrl+Enter: one clip, one request. PASS.
5. **Original + ES from the bank**: two files, one Undo takes both, moment back to Waiting, count down. PASS.
6. **Original + ES from the Clip button over a banked range**, then Undo: files and History gone, moment stays cut. FAIL (C2-4).
7. **Wi-Fi blip on a bank clip**: failed row, Retry after the network is back makes the file and marks the moment cut. PASS for the action; wording FAIL (C2-5).
8. **Wi-Fi blip on a Clip-button cut**: Retry silently does nothing. FAIL (C2-2). Private video: "Save for later" banks an empty moment. FAIL (C2-3).
9. **Stop making it** (X, Esc, queued second clip, Clip-button cut): PASS. Next Clip-button cut after it shows the stopped clip's name. FAIL (C2-8).
10. **Quit mid-download** (graceful and `kill -9`), relaunch: no orphan download process, no partial file, moment still Waiting, remake works, History persisted. PASS (`q1-quit.cjs kill|close`).
11. **Full folder** (real ENOSPC) and **folder under a file**: right sentence and Change folder button; button does nothing useful when the campaign has its own folder; R after the footer picker works but downloads again. PARTLY (C2-6).
12. **Quota done / nothing left / next video** end cards: all three buttons act. PASS.
13. **Bulk sheet**: paste from the "Add to Export" menu with 12 mixed rows (rating 15 and -3, emoji, past the end, backwards, other video, other campaign, cut link, CRLF), CSV file drop, PNG drop, garbage text, 300 rows (1.5 s), same sheet twice. PASS, with C2-11, C2-12.
14. **Save a moment for later** from a fresh In/Out, from the menu and with Ctrl B. FAIL (C2-1, C2-10).
15. **History**: today / yesterday / older split at local midnight (entries at -60 s and +30 s), pills (campaign, name, video title, unicode, no match), missing file greyed and buttons off. PASS.
16. **Destination menu**: opens dimmed, keyboard route, choice sticks; Ctrl+Enter while dimmed does nothing. PASS.
17. **Original + ES where the video has no Spanish track**: footer says "Makes 1 clip", one file. PASS.

