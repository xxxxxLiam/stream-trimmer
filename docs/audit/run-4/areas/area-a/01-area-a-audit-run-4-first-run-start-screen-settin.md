# Area A audit, run 4: first run, Start screen, settings, campaigns, sign-in and quality, Start fresh, clip length range

Branch `rebuild/canvas` at `f5365db` (v19.0.0 plus run 3 fixes #160, #165 to #170). Helper A. No product code changed. Not verified against real YouTube (stub yt-dlp, real ffmpeg and deno).

## Scope covered
Run 3 findings A3-1 to A3-6 (fix #168-era commit 609cb01), streak-2 re-checks (A-1 to A-16), run 2 items (A2-1 to A2-7, V18-F-1 to F-4), the A2-1 retry item run 3 left unverified, regression hunt on `aaa7abc..f5365db` (campaigns, settings, start, CentredDialog, Ctrl+Enter change c04d1e5), and 10 new user stories (below). **Not covered in run 4** (time box, about 60 minutes, and launch flakes under a loaded machine): A2-8 (Saved toast over the pill, needs the area C stub), A-16 (tip beside the form, s12 script died on an old overlay), A2-4 form refusal for "A/B" vs "A:B" re-run (name-taken/case refusal re-proved in u2), r2-a11 part 2 (junk paste alert; proved instead by n4 part A), n4 part B (power cut; passed earlier in this run, a later relaunch flaked), Languages chip with a real dubbed video, Final Cut fields (area D), native pick dialogs, Windows and macOS behaviour.

## How I ran it
Worktree `/home/user/audit-wt/area4-A`, stub root `/tmp/claude-0/audit/stub4-A` (copy of run 3's area A stub: logs argv, fakes browser probes), linked into `node_modules/electron/dist/resources/bin`. Scripts in `run-4/scripts/A/` (run 3 scripts retargeted, plus `u1` to `u8b`); outputs `run-4/proof/A/`. One app at a time under `xvfb-run`, clean-HOME launches for first-run stories. Two harness notes: (1) `a.close()` in `app2.cjs` now force-kills after 10 s, because the old scripts left node hanging until `timeout`; (2) launches flake ("context closed", "Process failed to launch") under load, so `lib2` retries; a few scripts (r2-a8 first try, r2-a11 part 2, n4 part B, s3/s8/s12 old wizard-era scripts) did not complete and are marked below.

## Run 3 findings
| ID | Verdict | One-line proof |
|---|---|---|
| A3-1 chip click after closing the form | **fixed** | x2-menu-after-refusal.txt: after Esc, `menu2` lists the 3 items with `aria-expanded: true` on the first click; after Cancel the first click also opens it |
| A3-2 Open on a folder not made yet | **fixed** | u4-open-missing.txt: Start screen chip and Settings Open both show "This folder will be made with your first clip." and nothing is created on disk. (Unverified: `showItemInFolder` is still called with the missing path, `filesService.ts:168`; what Windows does with it is unverified) |
| A3-3 Settings drawer keyboard | **fixed** | x3-drawer-focus.txt: first Tab lands on "Close Settings" (1 press, was 31); u3-drawer-kb.txt: opening by Enter puts focus on the drawer heading, 60 Tabs never leave the drawer, Shift+Tab wraps, Esc and the X both return focus to `ui-settings`, opening from the campaign menu also lands inside |
| A3-4 Start fresh dialog focus | **fixed** | sf3.txt and n5-sf-focus.txt: initial focus is "Keep my data" (in the dialog), Tab x8 cycles only the two buttons, Esc does nothing, i / Ctrl+Enter / Space / Enter start 0 downloads and do not reach the page |
| A3-5 Windows reserved names | **partly fixed** | u2-names-ui.txt: CON, con.txt, NUL., COM1, " lpt3 ", "Acme." refused in the form and in the rename field with a plain sentence. Still accepted: ".con" (folder becomes "con"), see A4-2. "Dr. Pepper Inc." is refused too (A4-5, polish) |
| A3-6 raw rgba scrim | **partly fixed** | `StartFreshDialog.tsx` now uses `bg-bg-overlay-50`; `CentredDialog.tsx:75` still has `style={{ background: "rgba(0,0,0,0.45)" }}` (grep: `rgba(0,0,0` in `src/renderer/src`) |
| A-17 probe wording ("cookies rotated" has no message) | **still open, unchanged** | r2-a8.txt: `probe cookies rotated` returns `inconclusive` with no `message`. No UI shows probe text |

## Streak re-checks
Streak before = reports in a row that confirmed the item fixed. A "fixed" here makes a streak-2 item 3 (skippable from run 5 if minor/polish; majors need 5).

| ID | Streak before | Verdict | Proof |
|---|---|---|---|
| A-1 signed-out 360p, pill, toast, drop cookies gives 1080 (major) | 2 | **fixed** (3) | r2-a1.txt steps 1 to 8: 360p footer and pill, toast opens sign-in page, signed in requests 1080, relaunch keeps it |
| A-2 / A-15 old-shape settings (phantom quota, garbage values) | 2 | **fixed** (3) | s11-oldshape.txt: 5 hostile shapes boot, 0 page errors, quota default 3 |
| A-3 pinned folder when the parent changes | 2 | **fixed** (3) | n6-settings-kb.txt step 5: clip lands in `Downloads/Clipr/Acme` after the Clips folder changed |
| A-4 campaign form replaces the old wizard | 2 | **fixed** (3) | u8b-tip-blocks-clip.txt, n1: paste opens the form with focus on Name |
| A-5 rename and folder from settings | 2 | **fixed** (3) | u2 rename path, u6-midday.txt step 2: rename keeps the pinned folder and the count |
| A-6 midnight rollover | 2 | **fixed** (3) | s5-rollover.txt: "2 of 3" becomes "0 of 3" at midnight, menu row too |
| A-7 double-click Delete | 2 | **fixed** (3) | r2-a5.txt: double-click deletes nothing, disarms after 5.6 s, on Back and on close; u5-delete.txt deletes with two paced clicks |
| A-8 end card buttons | 2 | **not confirmed** | s10-endcard.txt: "changed anything on screen: false" for both buttons. Code is wired (`App.tsx:595`, `focusPanel` opens the panel and focuses its tab), but on the default layout both panels are already showing, so the clipper sees nothing change. Streak not extended |
| A-9 / A-10 junk paste | 2 | **fixed** (3) | n4-interrupt.txt A1: "That is not a link to one video. Paste a YouTube video link." and the field is empty after relaunch |
| A-12 Space on a focused switch | 2 | **fixed** (3) | s13-keys-drop.txt: Space true to false, Enter back; n6 step 3 persists both switches. Dropping a file outside the zone does not navigate |
| A-13 cookie refusals | 2 | **fixed** (3) | r2-a8.txt and s4-signin.txt: 13 refusals with a plain sentence and next step; good and CRLF files sign in; file mode 600 |
| A-14 disconnect / cookie file | 2 | **fixed** (3) | r2-a8.txt: "cookie file removed by disconnect? exists: false" |
| A-16 tip beside the form | 2 | **not re-run** | s12 died on an old overlay; u8-after-create.png shows the tip only after the form closed |
| A-11 default folder | 1 | **fixed** (2) | n1, u1-day.txt, u2-names-ui.txt: only `Downloads/Clipr/<Campaign>`, made on the first save, nothing before |
| A2-1 rejected saved session (major) | 2 | **fixed** (3) | r2-a9c.txt: sentence "YouTube ended your sign-in. Sign in again, then Retry. Your range is kept."; footer "at 360p" and pill return. Run 3's open question is closed by u7-retry.txt: the row's Retry button starts the clip (request logged, "Podcast Long 6.mp4" saved). Ctrl+Enter does nothing there because the range moved into the row (no range left on the timeline); not a defect |
| A2-2 first clip during the sweep | 2 | **fixed** (3) | r2-a11.txt part 3: `auth mode=browser`, no sign-in toast |
| A2-3 "3 of 2" / Done for today | 2 | **fixed** (3) | a23-quota.txt, f2.txt, u1-day.txt (Acme quota 2: "1 of 2" then "Done for today", stays) |
| A2-5 double-click Delete | 2 | **fixed** (3) | r2-a5.txt |
| A2-6 no "Clipr data" folder | 2 | **fixed** (3) | n1 tree empty; u2-names-ui.txt "folders on disk: []" after creating 10 campaigns |
| A2-7 form focus | 2 | **fixed** (3) | r2-a11.txt part 1, u8b: typing without a click fills Name |
| V18-F-1 Start fresh loops | 2 | **fixed** (3) | sf3.txt steps 3 to 8: one backup, no dialog after reload or relaunch, same-day second backup "2026-11-25 2" |
| V18-F-3 / F-4 length rule | 2 | **fixed** (3) | n3-length.txt: 25:00:00 and 100:00:00 refused with a sentence; min 2:00 over max 1:00 swaps to 60..120 |
| A2-4, A2-8 | 2 / 1 | **not re-run** | see Scope |

## User stories
1. **First ever run, first clip (clean machine).** Paste a link, type a name with no click, Enter, follow the three tips (I, O, Ctrl+Enter). **Fail**: the clip never starts from the keyboard while the tip card is up; clicking Clip works. A4-1 (u8b, n1, u8).
2. **Agency day: three campaigns, quotas 2/1/3, length rules.** Clip in Acme, switch to Nova (quota met, "Done for today"), Zed (15 s clip against a 30 to 60 rule saved, counts 1 of 3), back to Acme (third clip over quota allowed), menu rows and relaunch counts agree, five distinct files in three folders. Pass (u1-day).
3. **Odd client names.** CON, con.txt, "Acme.", NUL., COM1, emoji, RTL override, zero-width space, NFC and NFD "Café", case twin "ACME", "Mr. Beast". Mixed: A4-2, A4-3, A4-5. No folders made until a clip. Rename path refuses the same reserved names and allows a case-only rename. (u2-names-ui, u2-names.test.ts)
4. **Settings by keyboard, all day.** Open by Enter, Tab 60 times, Shift+Tab, Esc, X, open from the campaign menu, nested Campaigns then Nova, Esc. Pass (u3-drawer-kb, x3, n6).
5. **Updater sees the one-time prompt.** Esc does nothing, double-press Start fresh gives one backup, clip file kept, no dialog after reload or relaunch; Keep my data; second profile same day gets "2026-11-25 2". Pass (sf3, n5).
6. **Open a folder that is not made yet.** Start screen chip and Settings Open say so, nothing created. Pass (u4). The "after a clip" leg of u4 did not run because of A4-1 (the clip never started).
7. **Delete every campaign, then clip.** Delete Nova, then Acme (two paced clicks each): chip moves to the remaining campaign, last delete leaves the video open with "Create a campaign to keep moments for it.", the clip file survives. Ctrl+Enter with no campaign does nothing and says nothing: A4-4 (u5-delete).
8. **Mid-day edits.** One clip, rename Acme to "Acme TV" (folder pinned, count kept), quota 3 down to 1 with 2 done ("Done for today"), set a 0:30 to 1:00 rule, mark 15 s: export bar says "15 s under Acme TV's 0:30", the clip still saves; relaunch keeps everything. Pass (u6-midday).
9. **Signed-out day, session rejected, retry.** 360p footer and pill, drop cookies, 1080 requested, rejected session says so, Retry starts the clip. Pass (r2-a1, r2-a9c, u7-retry).
10. **Cookie file mistakes.** Folder, missing, 6 MB, facebook, lookalike domain, expired, empty, JSON, binary, spaces, CRLF good. Pass (r2-a8, s4).
11. **Old and hostile settings.** Minimal campaigns, active id pointing at a deleted campaign, garbage and negative quotas: boot with defaults, 0 page errors. Pass (s11); length rule edge inputs pass (n3).
12. **Midnight with the app open.** Pass (s5).
13. **Junk pasted at the Start screen, then relaunch.** Pass (n4 part A).

