# Area A audit, run 3: first run, Start screen, settings, campaigns, sign-in and quality, Start fresh

Branch `rebuild/canvas` at `aaa7abc`. Helper A. No product code changed. Not verified against real YouTube (stub yt-dlp, real ffmpeg and deno).

## Scope covered
Run 2 re-checks (A2-1 to A2-8, V18-F-1 to F-7 where in area A), run 1 leftovers (A-11, A-17), and new since run 2: Start fresh dialog (#132, #137, #158), campaign clip length range (#145), no folders made until a clip is saved (#158), quota count by range (#158), shared sign-in signal (#130). Plus regression hunt on `150c05f..aaa7abc` in campaigns, settings, start, system and settings-store files, and 16 user stories.
**Not covered in run 3**: Languages chip with a real dubbed video, Final Cut fields in the campaign view (area D owns them), real YouTube, real browser profiles, native pick dialogs (stubbed), Windows and macOS behaviour, the "A2-8 Saved toast over the pill" re-run (a22-a28 needs the area C stub; run-2 v18 verdict stands, not re-run), V18-F-5/6/7 (areas D, C, F own them).

## How I ran it
Worktree `/home/user/audit-wt/area3-A`, stub root `/tmp/claude-0/audit/stub3-A` (run 2 area A stub: logs argv, fakes browser probes), linked into `node_modules/electron/dist/resources/bin`. Clean-HOME launches (XDG user dirs) for first-run and Start fresh so "Downloads" is real. One app at a time under `xvfb-run`. Scripts, `lib2.cjs` (now with `cleanHome`) and `app2.cjs` (sets `CLIPR_SKIP_START_FRESH=1` by default; Start fresh scripts pass `0`) in `run-3/scripts/A/`; outputs in `run-3/proof/A/*.txt`. Launches flake under load ("context closed", "process failed to launch", retried); a truncated settings.json was also launched by hand to rule out a launch crash (it starts, keeps `settings.json.corrupt-<hash>`).

## Run 2 findings
| ID | Run 3 result | One-line proof |
|---|---|---|
| A2-1 rejected saved session | **fixed** (engine half #130, renderer half #155) | r2-a9c.txt: row says "YouTube ended your sign-in. Sign in again, then Retry. Your range is kept."; signal `lowQualityWithoutSignIn:true`, footer "at 360p" and pill appear. (Ctrl+Enter retry in that script logged no request; see Unverified) |
| A2-2 first clip during the sweep | **fixed** | r2-a11.txt part 3: clip waits, `auth mode=browser`, no sign-in toast |
| A2-3 "Done for today" / "3 of 2" | **fixed** (with V18-F-2) | a23-quota.txt: quota 2, two same-title clips read "1 of 2" then "Done for today"; f2-precollide.txt: three clips, file collision `Podcast Long.mp4` present, clipId "Podcast Long" x3, header "Done for today" after the second and stays |
| A2-4 "A/B" vs "A:B" | **fixed** | r2-a3.txt: "A:B" refused "Another campaign already saves to a folder with that name." (but see A3-5 for Windows names) |
| A2-5 double-click Delete | **fixed** | r2-a5.txt: double-click (30 ms) deletes nothing, armed label "Click again to delete Acme podcast", disarms after 5.6 s, on Back and on drawer close |
| A2-6 "Clipr data" folder | **fixed** | n1-firstrun.txt: clean HOME tree is empty after launch and after creating the campaign; `Downloads/Clipr/<Campaign>/<clip>.mp4` appears with the first clip. Settings still name `Downloads/Clipr data` (not created) |
| A2-7 form focus | **fixed** | n1-firstrun.txt step 2 and r2-a11.txt part 1: typing without a click fills Name; focus is `ui-campaign-name`. The menu path "New campaign" is also fine, but see A3-1 |
| A2-8 Saved toast over the pill | not re-run (fixed on v18 per v18-features; needs the area C stub) | |
| V18-F-1 Start fresh loops | **fixed** (#158) | sf3.txt: double-press Start fresh gives one backup `2026-11-25`, dialog gone, window reload and relaunch show no dialog; Keep + reload: no dialog |
| V18-F-2 Clip-button count | **fixed** (#158) | same as A2-3 |
| V18-F-3 length rule above 24 h | **fixed** | n3-length.txt: "25:00:00" and "100:00:00" refused with "A clip length rule can be at most 24:00:00." and the field keeps the old value |
| V18-F-4 length ends friction | **fixed (by design change)** | n3-length.txt: min "2:00" with max "1:00" stores 60..120 (the two ends swap, #155); no refusal, no dead end |

## Run 1 leftovers
| ID | Run 3 result | Evidence |
|---|---|---|
| A-11 default folder | **fixed** | n1-firstrun.txt: only Downloads/Clipr, made on the first save; no second folder |
| A-17 probe wording | **partly fixed, unchanged** | r2-a8.txt: expired, rate-limited and unavailable all carry plain messages; "cookies rotated" still returns `inconclusive` with no message. No UI shows probe text, so no clipper-visible effect |
Run 1 items run 2 marked fixed (A-1 to A-10, A-12 to A-16): A-1 (r2-a1.txt: signed out 360p + pill + toast, drop cookies gives `requested=1080 auth=app` also for a campaign stored as 360, relaunch keeps it), A-2/A-15 (s11-oldshape.txt: old-shape campaigns load, quota default 3, garbage values clamped), A-3 (n6: pinned campaign keeps its folder when the parent changes; new campaigns follow `<Clips>/<Name>`), A-6 (s5-rollover.txt: "2 of 3" becomes "0 of 3" at midnight with no interaction), A-7 (r2-a5), A-9/A-10 (r2-a11 part 2, n4 junk paste: "That is not a link to one video. Paste a YouTube video link."), A-13 (r2-a8.txt: 14 refusals plain, perms 600) re-run and still pass. Not re-run (fixed in run 2, not cheap): A-4, A-5, A-8, A-12, A-14, A-16.

## User stories
1. **First ever run, clean machine.** Launch, paste a link, type a name with no click, Enter, make a first clip. Pass: nothing in Downloads before the clip, then `Downloads/Clipr/Acme podcast/Stub Video.mp4`, header "1 of 3 today" (n1-firstrun).
2. **Updater sees the one-time prompt, hammers Start fresh.** Esc does nothing, double-press: one backup, data cleared, clip file kept, back on the Start screen, no dialog after reload or relaunch. Pass (sf3). Tab handling: A3-4.
3. **Updater picks Keep my data, reloads.** Pass: no dialog, data intact (sf3 step 7).
4. **Second profile same day picks Start fresh.** Pass: backup `2026-11-25 2`, first one untouched (sf3 step 8).
5. **Updater with a custom clips folder starts fresh, then does a real day.** Pass: Start fresh, paste link, new campaign "Acme", clip lands in `Downloads/Clipr/Acme`, old clip in `MyClips/Acme` untouched, History shows only the new clip (n7-updater-e2e; its relaunch step failed to launch under load, relaunch after Start fresh is proven in sf3 step 6).
6. **Agency wants 0:30 to 1:00 clips.** Typed 0:30, 30, 0:30.5, -5, abc, 0, 1:00:00, 0:90, Arabic digits, 25:00:00, 1e3: each accepted or refused with a plain sentence, no stale value stored, ends swap sensibly. Pass (n3-length).
7. **Quota of 2, three clips from one video, one name already on disk.** Pass: counts 1, "Done for today", stays (f2-precollide, a23-quota).
8. **Odd client names.** Emoji, Japanese, padded spaces, "A  B" vs tab, `<b>`, 60 chars, "." and "..": no path escape, collisions refused with a sentence, nothing created on disk until a clip. CON, NUL., COM1 accepted: A3-5 (n4-interrupt).
9. **Power cut mid-clip.** SIGKILL while a download is held, relaunch: settings.json parses, no partial file, count unchanged, next clip works. Pass (n4 part B); the interrupted range is simply gone (observation, below).
10. **Junk pasted at the Start screen, then relaunch.** Pass: sentence, field empty after relaunch, cold start usable (n4 part A, r2-a11 part 2).
11. **Signed-out day, then a rejected session.** Pass (r2-a1, r2-a9c): 360p footer and pill, drop cookies, 1080 requested, rejected session says so and brings the pill back.
12. **Cookie file mistakes.** Folder, missing, 6 MB, facebook, lookalike domain, expired, empty, JSON, binary, spaces, CRLF good: pass (r2-a8).
13. **Quota, stepper and settings toggles from the keyboard.** Quota bounds 1 and 99 hold; Space flips both switches and both persist across relaunch; Clips folder Change to a path that does not exist is accepted. Drawer keyboard route: A3-3 (n3, n6, x3).
14. **Creates a second campaign, backs out, reopens the menu.** Fail: A3-1 (x2).
15. **Midnight with the app open.** Pass: 2 of 3 becomes 0 of 3, menu row too (s5-rollover).
16. **Old and damaged settings.** Old-shape campaigns, null entries, array instead of list, missing ids: all load, no page errors (s11, n8). Truncated file keeps `.corrupt-<hash>` and starts fresh; `null` shows "Clipr couldn't read your saved settings, so it started fresh." (n8).

