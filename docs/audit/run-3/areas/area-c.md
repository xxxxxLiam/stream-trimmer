# Area C, run 3: making clips, Export bank, History, import

Build `aaa7abc` (`rebuild/canvas`), worktree `/home/user/audit-wt/area3-C`. No product code changed. Stub yt-dlp, **not verified against real YouTube**.

## Scope covered
Inventory 3.C and "Making clips": Clip button and Ctrl+Enter, bank Make, Undo, Stop, failures and Retry (403, offline, private, bot check, unavailable, drive missing), Export `+` (Add a moment, Import moments), Ctrl+B, import with out-of-range times (#156), History, and the V18-M-1..M-4 re-run. Time boxed to about 75 minutes: some run 2 scripts were not re-run (listed below).

## How I ran it
Real packaged-shape app under xvfb, one instance at a time, real ffmpeg/ffprobe/deno. Stub root `/tmp/claude-0/audit/stub3-C`: run 2's section-cutting `yt-dlp` stub (cuts each `--download-sections` range out of a 2 h `big.mp4`) plus two additions in `scripts/C/stub3-C-yt-dlp.js`: it **answers the engine's auth probes** (a `--simulate --verbose` run with `--cookies-from-browser` or `--cookies` prints "Found YouTube account cookies", so the engine sees a signed-in session; `probeOk:false` turns that off; `noBrowser` answers "could not find chrome cookies database"), and it logs every argv to `argv.log`. Scripts: `/mnt/project-files/audit/run-3/scripts/C/` (top level = run 3 and v18 scripts, `r2/` = run 2 scripts with paths updated). Run from the worktree: `PATH=/tmp/claude-0/realbin:$PATH xvfb-run -a --server-args="-screen 0 1440x900x24" node <script>`. Proof: `proof/C/`.

## Run 2 findings (re-run on aaa7abc)

| ID | Verdict | One-line proof |
|---|---|---|
| C2-1 Add a moment / Ctrl B ignore a marked part | **fixed** | `vc1`: Ctrl+B banks `Podcast Long 1200-1245`, text "Saved for later as Podcast Long."; Add a moment then says "Already saved as Podcast Long." |
| C2-2 Retry on a Clip-button cut does nothing | **fixed** | `c3-stories n2`: 403 row "Retry / Copy details", Retry makes the file (cut `*1200-1245`), History has it. Offline: the row now waits and resumes by itself (`vc5`) |
| C2-3 Save for later banks an empty moment | **fixed** | `vc3`: bank `{label:"Podcast Long", segments:[1200-1245]}`, Waiting row shows 0:20:00-0:20:45 |
| C2-4 Undo of a Clip-button clip leaves the moment cut | **fixed** | `vc4`: Original and Original + ES: after Undo b1 banked, used 0, History and files empty, Waiting count back to 2 |
| C-8 / C2-5 every failure reads "YouTube stopped" | **fixed** | `vc5`: offline "No connection. It picks up where it stopped...", then after the online event twice "No internet connection. Retry, Copy details"; 403 "YouTube refused the media request... Retry, Copy details"; bot "Sign in, Retry"; private "This video is private... Show video in browser, Save for later"; removed "This video was removed or isn't available." |
| C2-6 Change folder is a dead end | **fixed** | `vc6`: row "The drive with Acme's folder isn't connected... Change folder"; after picking, the campaign `clipsDir` is the picked folder, the clip is made there (`Honest Version.mp4`), b1 cut |
| C2-7 lane `Podcast 214 1` vs file `Podcast Long` | **fixed** | `r2/n1-lanename`: lane label and file agree (`Podcast Long`, repeats `Podcast Long 2`, `3`; transcript name `Story Never`) |
| C2-8 wrong name on the next Clip-button row | **fixed** (spot) | `vc9`/`n6`: rows read `Podcast Long` for the Clip-button cut and `Big Deal` for the bank clip, each in order. `r2/c3-stale-row` not re-run (needs a lib missing from the folder) |
| C2-9 Make during a Clip-button cut not queued | **fixed** | `vc9` (with probes answered): cuts serial 3000-3040 then 2470-2511, both files, each with its own Undo while its window lasts (`n5`: two bank clips, two Undo rings; `n6`: Clip button while a bank clip makes is queued, both Undo rings) |
| C2-10 moment saved as `B01` | **fixed** | `r2/m3-b01`: "Saved for later as Podcast Long.", Waiting row `Podcast Long 0:08:02-0:08:35` |
| C2-11 sheet with no video column ignored | **not re-run** | `r2/i3-import-dups` click is blocked by the drawer's new layout (script stale); the menu route works (`r2/i1`, `r2/i2`) |
| C2-12 duplicate-name rows | **partly checked** | `r2/i1`: both duplicates flagged, row now offers **Rename** and Skip (the old dead end is gone); skip-then-recheck not re-run |
| C2-13 file name differs from row | **fixed** | `r2/x1-collide`: existing `Podcast Long.mp4` kept intact, new file `Podcast Long 2.mp4`, History says `Podcast Long 2.mp4`; unicode `Café Crème 2` likewise; Undo removes only the new file |
| C2-14 Esc on import drawer loses focus | **fixed** | `r2/i2-import`: Esc closes, focus on "Add to Export" |
| A2-1 rest (rejected session row) | out of area (A) | `vc5` bot-check row shows "Sign in, Retry" |
| V18-M-1 private reads "members" | **fixed** | `vc5`: "This video is private, so it can't be downloaded. Your range is kept." |
| V18-M-2 Copy details after repeated offline failure | **fixed** | `vc5`: third failure row "No internet connection. | Retry | Copy details" |
| V18-M-3 Ctrl+B / Add a moment feedback and rename | **fixed** (one gap: C3-3) | `vc1`, `n6`: "Saved for later as ...", second press "Already saved as ..." and no rename |
| V18-M-4 Clip + bank Make both on "Preparing", second failed | **stub artefact, with a real residual (C3-1, C3-2)** | see below |

### V18-M-4 detail
With the stub answering the auth probes both cuts succeed in order: `vc9` (browser probes answered, `auth=browser`, requested 1080) and `vc9c` (no session, `noBrowser`, `auth=none`, requested 360): files `Podcast Long.mp4` and `Big Deal.mp4`, History both, cut order 3000-3040 then 2470-2511. With the probes left unanswered (`probeOk:false`, the old stub: every probe is "inconclusive") the failure returns (`vc9b`, `c3-m4-inconclusive`): the first cut sits on "Preparing" for the whole sign-in sweep, then both requests reach the engine with `auth mode=none`, nothing is made, the row says "YouTube ended your sign-in. Sign in again, then Retry." (Big Deal only). So the race is **not** the shared queue; it is how the app reads a sweep that never decides. That is rare on a real machine (a missing browser profile answers at once), so I rate it low, but the sentence and the lost first row are real: C3-1, C3-2.

## Run 1 leftovers
All run 1 items were fixed or partly fixed in run 2 and the partly-fixed ones (C-2, C-5, C-6, C-12) are the C2 rows above, now fixed (C-2 = C2-7, C-5 = C2-4, C-6 = C2-6, C-12 = C2-8/C2-9). Run 2 "fixed" items re-run cheaply: C-1/C-15 (`r2/s1-clip`: rename `Hot Pick`, repeat `Hot Pick 2`, `CON`/1 word/3 words/emoji/`/`/blank/leading hyphen refused, double press makes one clip), C-7 (`r2/c1-cancel`: Stop by X and by Esc both return the moment to Waiting, no process, no file, no History), C-13 (`r2/i1`), C-9 end cards, C-10/11 destination menu, C-3 padding, quit mid-download: **not re-run in run 3** (time box; `r2/q1-quit` needs a helper module missing from the folder; `r2/e1`, `m2`, `p1`, `v3`, `v5` not reached).

## User stories (run 3)
1. **Marked part, Ctrl+B, then Add a moment** (`vc1`): saved with a name, second press says already saved. PASS.
2. **403 on a Clip-button cut, Retry** (`n2`): row with Retry and Copy details, Retry makes it. PASS.
3. **Failed clip A, then the clipper marks B and presses Clip** (`c3-failed-then-next`): A's row and range vanish. FAIL (C3-3).
4. **Wi-Fi drops on a bank clip** (`vc5`): waits, resumes on the online event, third failure gives Retry + Copy details. PASS.
5. **Private video, Save for later** (`vc3`): the range is banked with times. PASS.
6. **Clip button over a banked range, then Undo** (`vc4`, both languages): moment back to Waiting. PASS.
7. **Drive unplugged, Change folder** (`vc6`): sentence, picker, clip made in the new folder. PASS.
8. **Two bank clips queued** (`n5`): serial, two Undo rings. PASS.
9. **Clip button while a bank clip makes** (`n6`): queued behind it, both made, both Undo rings. PASS.
10. **Import with times past the end** (`n1`, video 2:14:33): out past end becomes "Ran past the end; stops at 2:14:33", in at or past the end refused "This part isn't in the video", clamped moment made as `*8040-8073`. PASS (note C3-4).
11. **Clip and bank Make together while sign-in is undecided** (`vc9b`, `c3-m4-inconclusive`): FAIL (C3-1, C3-2).
12. **Same name twice, collisions, unicode name** (`r2/s1`, `r2/x1`): PASS.
13. **History: days, pills, missing file** (`r2/h1`): PASS.
14. **Ctrl+B with nothing marked** (`n6`): nothing happens and nothing is said. (C3-4)

## Findings

### C3-1  A clip fails with "YouTube ended your sign-in" for someone who was never signed in, when the sign-in check cannot decide
- **Severity**: minor
- **Status**: confirmed (with the stub's probes unanswered; not seen when the probes answer)
- **Steps**: 1. Stub with `probeOk:false` (every browser probe is "inconclusive"), stub slowed (`progressDelayMs` 1000). 2. Mark 50:00-50:40, press Clip. 3. 1.5 s later press Make on Big Deal. 4. Wait about 40 s.
- **Expected**: when no session can be found the clips go out at 360p (as in `vc9c`, "at 360p"); a never-signed-in person is not told their sign-in ended.
- **Actual**: both requests go to the engine as 1080 with `auth mode=none` and are refused; the row says "YouTube ended your sign-in. Sign in again, then Retry." with Sign in and Retry. Nothing is made.
- **Proof**: `proof/C/c3-m4-inconclusive.txt`, `proof/C/vc9b-race-noprobe.txt`; scripts `scripts/C/c3-m4-inconclusive.cjs`, `vc9b-race-noprobe.cjs`
- **Suspected file**: `src/main/features/engine/services/download/sessionPhase.ts:20-35` (no session answers `YOUTUBE_AUTH_REQUIRED`), renderer quality choice while the sweep is undecided

### C3-2  Two clips fail while one row is shown: the first one's failure is never shown
- **Severity**: minor
- **Status**: confirmed (same setup as C3-1)
- **Steps**: as C3-1.
- **Expected**: each failed clip keeps its row (or the panel says two failed).
- **Actual**: only the last (Big Deal) row is drawn; Podcast Long, whose marks were cleared when Clip was pressed, has no row and no Retry. Big Deal returns to Waiting.
- **Proof**: `proof/C/c3-m4-inconclusive.txt` (t+40 s row, bank, History empty)
- **Suspected file**: `src/renderer/src/features/clips/hooks/useExportMutations.ts` (one `makingId`/row)

### C3-3  A failed Clip-button cut disappears, with its range, when the next clip starts
- **Severity**: major
- **Status**: confirmed
- **Steps**: 1. Open the Acme fixture; stub yt-dlp failing with `HTTP Error 403: Forbidden`. 2. Mark 50:00-50:40 (3000-3040), press Clip: row "YouTube refused the media request for this video. Try again in a moment. | Retry | Copy details". 3. Restore the stub, mark 83:20-84:00 (5000-5040), press Clip. 4. Wait for it to finish.
- **Expected**: the failed clip is not silently dropped: the 403 copy offers Retry and the product's rule is that a failure keeps the range (the private/bot rows say "Your range is kept").
- **Actual**: the second clip is made; the failed row is replaced, there is no Retry button, the bank, History and used ranges hold nothing for 3000-3040. The marks were cleared when Clip was pressed (`cutMarked`). The clipper has no way back to that range except remembering its times.
- **Proof**: `proof/C/c3-failed-then-next.txt`, `proof/C/c3-n2.txt` (step 4 shows Retry buttons 0)
- **Suspected file**: `src/renderer/src/routes/App.tsx` `cutMarked`/`cutQueue` (marks cleared at press, failed row not kept in a list)

### C3-4  Ctrl+B and Add a moment with nothing marked do nothing and say nothing
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Open a video with nothing marked. 2. Press Ctrl+B, or Export `+` > Add a moment.
- **Expected**: a short line ("Mark a part first"), like the "Saved"/"Already saved" lines.
- **Actual**: bank unchanged, no text (`n6` step 2, `r2/i2`).
- **Proof**: `proof/C/c3-n6.txt`, `proof/C/r2/` i2 output
- **Suspected file**: `src/renderer/src/routes/App.tsx` addMoment

### C3-5  Importing a row that runs past the end can make a one-second moment with no warning about length
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Open a video of 2:14:33. 2. Import moments, paste `One Second, 2:14:32, 2:30:00`. 3. Bank it and Make it.
- **Expected**: the "Ran past the end; stops at 2:14:33" line, plus a hint it is now 0:01 (a clip for a campaign of 20 to 60 s).
- **Actual**: banked and made as `*8072-8073` (0:01), no length warning. (No minimum length rule exists in decisions-current; flagged because the clamp can produce it.)
- **Proof**: `proof/C/c3-n1.txt`
- **Suspected file**: `src/renderer/src/features/import/utils/momentRows.ts:114-118`

## Unverified (needs real network/Mac/Windows)
Real YouTube downloads, real sign-in/sweep results, the real "update tools and retry once" path, real 403/offline messages from yt-dlp, Spanish dub audio, Final Cut/Premiere/CapCut handoff, Windows/Mac pickers.

## Not covered in run 3
`r2/q1-quit` (quit/SIGKILL mid-download and relaunch; the crash note and free-space check added in #135/#137), `r2/c3-stale-row`, `r2/i3-import-dups` (stale script), `r2/u1`, `v5`, `e1`, `e2`, `m2`, `p1`, `v3`, `v6`, `r1`, `l1`, `v1`, `n2`; the "full folder" ENOSPC case (tmpfs not mounted); a 2-hour relaunch persistence check; History re-run after relaunch.

## Passed (proved in the running app)
Ctrl+B / Add a moment banking and confirmation; Retry on a Clip-button cut after 403; Save for later keeps the range; Undo of a Clip-button clip (Original and Original + ES); every failure cause has its own sentence and buttons, with Copy details after repeated offline failure; offline waits and resumes on its own; drive missing and Change folder remake in the new folder; serial queue for bank-to-bank and Clip-vs-bank, each with its own Undo ring and name; import with out-of-range times (clamp, refuse, Make cuts to the end); naming rules and collisions (never overwritten, History matches the file); Stop making it (X and Esc); History days, pills and missing-file state.
