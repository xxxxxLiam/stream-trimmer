# Area C, run 4: making clips, Export bank, History, import

Build `f5365db` (`rebuild/canvas`, v19.0.0 + run 3 fixes), worktree `/home/user/audit-wt/area4-C`. No product code changed. Stub yt-dlp, **not verified against real YouTube**. Time boxed to about 60 minutes.

## Scope covered
Clip button and Ctrl+Enter, bank Make, Undo (Original, Original + ES), Stop, failures and Retry (403, offline, private, bot check, unavailable, drive missing, folder full), failed cuts kept as moments, serial queue, collisions and naming, padding and extra seconds, Export `+` (Add a moment, Import moments), Ctrl+B, import (tab, header, plain lines, 2000 rows, out-of-range times, short moments), End cards, destination menu, History (days, pills, missing file), quit and SIGKILL mid-download, renderer crash mid-clip, full folder (ENOSPC), two campaigns in one session, relaunch.

## How I ran it
Real packaged-shape app under xvfb, one instance at a time, real ffmpeg/ffprobe/deno. Stub root `/tmp/claude-0/audit/stub4-C` (run 3's section-cutting yt-dlp stub that answers the auth probes, plus a 2 h `big.mp4`), linked into `node_modules/electron/dist/resources/bin`. A 300 KB tmpfs (`/tmp/claude-0/audit/vC4-full`, mounted this run) gave a real ENOSPC. Scripts: `/mnt/project-files/audit/run-4/scripts/C/` (run 3 scripts with paths updated; `r2/` = run 2 scripts; new ones start `n-`). Run from the worktree: `PATH=/tmp/claude-0/realbin:$PATH xvfb-run -a --server-args="-screen 0 1440x900x24" node <script>`. Proof: `/mnt/project-files/audit/run-4/proof/C/`.

**The quit/SIGKILL, free-space and ENOSPC gap from run 3 is closed.** `r2/q1-quit` needs no missing module any more (the folder now holds `r2/vlib.cjs`; I pointed it at `stub4-C` and this worktree). Quit by close and by SIGKILL both ran: no orphan yt-dlp process, bank intact, remake after relaunch works. Free-space and ENOSPC ran on the tmpfs and found C4-1.

## Run 3 findings

| ID | Verdict | One-line proof |
|---|---|---|
| C3-1 clip fails "YouTube ended your sign-in" when the sweep can't decide | **fixed** | `c3-m4-inconclusive`: both requests now go out `requested=360 auth=none`, Podcast Long is made (History has it); no "ended your sign-in" row. Note: Big Deal still read "Preparing" when the 44 s watch ended (slow, not failed) |
| C3-2 two clips fail, first failure never shown | **fixed** | `n-fail2`: A fails, B fails: row "Kept the clip that failed in Waiting.", B keeps Retry, A is banked as a moment |
| C3-3 failed Clip-button cut vanishes when the next clip starts | **fixed** | `c33` (verify script): after B, bank holds `3000-3040` (row "B01 0:50:00-0:50:40"), `c3-failed-then-next`: "Kept the clip that failed in Waiting." See C4-3 for the name |
| C3-4 Ctrl+B / Add a moment with nothing marked says nothing | **fixed** | `n-edge`, `c3-n6`, `r2/i2`: "Mark a part first." |
| C3-5 import can make a 1 s moment with no length warning | **fixed** (with a campaign minimum set) | `n-short`: with `lengthMinSec` 30, "29 s under Acme's 0:30" and "20 s under Acme's 0:30". Without a minimum set there is no line, by design (rule is `lengthMinSec`, not `targetMinSec`). See C4-4 |
| C2-11 sheet with no video column | **fixed** | `r2/i2`: rows with no link bank into the open video ("This video") |
| C2-12 duplicate names: skip then recheck | **fixed** | `r2/i1`: both duplicates flagged, Rename and Skip offered; bank result consistent |
| C2-8 stale row (`c3-stale-row`) | **fixed** | `r2/c3-stale-row`: row reads Podcast Long, Waiting list unchanged |
| Not covered in run 3, now run: quit/SIGKILL, ENOSPC | **ok / new finding** | `r2/q1-quit` kill and close, `r2/d1-diskfull`; see C4-1 |

## Streak re-checks (items at streak 2, third report)

| ID | Streak before | Verdict | Proof |
|---|---|---|---|
| C-1 / C-15 clip name reaches file, rename, reserved names | 2 | fixed (third) | `r2/s1-clip`: `Podcast Long`, rename `Hot Pick`, repeat `Hot Pick 2`, `CON`/1 word/3 words/emoji/`/`/blank/`-Bad` refused, double press makes one clip |
| C-3 extra seconds / padding | 2 | fixed (third) | `r2/p1-padding`, `r2/v3-extra-seconds`: `*1198-1248` for 1200.4-1245.7, edges clamp, join merges at gap 4 |
| C-4 sheet paste in Copy-format shape | 2 | fixed (third), see C4-2 for a neighbour | `r2/i1`: tab sheet with header, 8 columns, bank + campaigns |
| C-7 Stop on a slow clip | 2 | fixed (third) | `r2/c1-cancel`: X and Esc return the moment to Waiting, no process, no file, no History; Stop with B queued; Stop on a Clip-button cut keeps the range |
| C-9 end cards | 2 | fixed (third) | `r2/e1-endcard`, `r2/e2-endcard-history`: "Open the bank" focuses Export, "Open a video" focuses Videos |
| C-10 / C-11 destination menu | 2 | fixed (third) | `r2/m2-dest`: opens while dimmed, focus in, arrows/End, Esc returns focus, Enter picks. (Final Cut item absent on Linux, platform rule) |
| C-13 import names / file name vs row | 2 | fixed (third) | `r2/i1` (emoji, `A/B:C*?`, 3-word names flagged), `r2/x1-collide` (existing file kept, `Podcast Long 2`, `Café Crème 2`, Undo removes only the new one) |
| C-14 Clip over a waiting range | 2 | fixed (third) | `c3-n6` step 4: bank `Podcast Long:cut`, History `Podcast Long 5.mp4`, no duplicate Waiting row |
| C2-1 Add a moment / Ctrl+B keep the marked part (major, needs 5) | 2 | fixed (third) | `vc1`: "Saved for later as Podcast Long.", second press "Already saved as Podcast Long." |
| C2-2 Retry on a Clip-button cut (major) | 2 | fixed (third) | `c3-n2`: 403 row "Retry / Copy details", Retry makes `*1200-1245`; offline row waits and resumes by itself (`vc2` is stale: it expects Retry on the offline row, which now has none by design) |
| C2-3 Save for later banks the range (major) | 2 | fixed (third) | `vc3`: bank `{label:"Podcast Long", segments:[1200-1245]}` |
| C2-4 Undo of a Clip-button clip (major) | 2 | fixed (third) | `vc4`: Original and Original + ES, after Undo b1 banked, used 0, History and files empty |
| C-8 / C2-5 failure sentences | 1 | fixed (second) | `vc5`: offline, bot ("Sign in, Retry"), private ("Save for later"), removed |
| C2-6 Change folder | 1 | fixed (second) | `vc6`: clip made in the picked folder, campaign `clipsDir` updated |
| C2-9 / V18-M-4 Make during a Clip-button cut | 1 | fixed (second) | `vc9-race`, `c3-n5`, `c3-n6`: serial, both files, two Undo rings |
| C2-13 file name collision | 1 | fixed (second) | `r2/x1-collide` |

## User stories (run 4)
1. **Quit the app mid-download** (`r2/q1-quit close`): PASS. No orphan process, bank intact (b1 still banked), relaunch, remake works.
2. **SIGKILL mid-download** (`r2/q1-quit kill`): PASS. Same.
3. **The page process dies mid-clip** (`n-crash`): PASS. Window comes back, "Clipr closed unexpectedly. Your work is back." with Send report / Copy details, bank intact, yt-dlp stopped.
4. **Drive/folder full** (`r2/d1-diskfull`, `n-freespace`): PASS on the outcome ("The folder is full... Change folder" and a remake in the new folder), but FAIL on the pre-check: C4-1.
5. **A day across two campaigns** (`n-day`): Clip on Podcast (Acme), switch to Founder and Make a bank row, switch to Nova and Clip, relaunch. PASS. Files land in the right campaign folders (`Acme/Founder Story.mp4`, `Acme/Podcast Long.mp4`, `Nova/Q3 Town.mp4`), History grouped Today with campaign names, counts "1 of 2 today" for Nova, used ranges per campaign, survives relaunch.
6. **Two Clip-button cuts fail (403), then the connection is back** (`n-fail2`): PASS. Both ranges kept, Retry on the latest, the other banked and made from the bank. Naming issue C4-3.
7. **Nothing marked / over-long range / double press / Undo then remake / Undo expiry** (`n-edge`): PASS. "Mark a part first." for Ctrl+B and Ctrl+Enter, Clip dimmed with a reason, double click plus two Ctrl+Enter make one clip, Undo returns the file and History, Make x3 on one row makes one file, the Undo ring ends at 8 s and the file stays. A 200 s range (campaign hard max 90 s) is made without a warning on the Export panel; the timeline's own length verdict belongs to area B, not logged.
8. **2000-row paste** (`n-state`): PASS. Drawer ready in 253 ms, banked 2000 rows, the app stays responsive.
9. **Odd or old settings rows** (`n-state`): PASS. Bank rows with missing segments or null label are dropped, nothing crashes, no renderer errors; the "today" count honours local midnight (a use at 23:59 yesterday is not counted, 00:01 is).
10. **Import with times past the end, short moments** (`c3-n1`, `n-short`): PASS. Clamp, refuse, "29 s under Acme's 0:30"; plain-line clamp is silent (C4-4).
11. **Names in the import drawer** (`n-import-comma`, i1): FAIL for header-less `name, start, end` lines: C4-2.
12. **Failure copy for every cause, Ctrl+B twice, Clip over a banked range, Make queue** (`vc5`, `c3-n5`, `c3-n6`, `vc9`): PASS.
13. **History: days, pills, missing file, relaunch** (`r2/h1`, `n-day`): PASS. Today/Yesterday/older groups, pills combine and are case-blind, "File missing" rows, same list after relaunch.
14. **Same name twice, collisions, unicode, rename** (`r2/s1`, `r2/x1`): PASS.

