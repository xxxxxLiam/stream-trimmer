# Area A audit, run 2: first run, start, settings, campaigns, sign-in

Branch `rebuild/canvas` at `150c05f`. Helper A. No product code changed.

## Scope covered
Inventory 3.A plus section 5 for area A: cold start paste (button, Ctrl V, typed, copied-link offer), campaign form A, quota and day count, folder per campaign, rename/folder change from the campaign view, delete safety, midnight rollover, end-card buttons, Settings toggles, sign-in (launch sweep, pill, Help sign-in page, picker/drop refusals, 360 vs 1080 in the engine log, relaunch, session expiry).
**Not covered in run 2**: junk pasted text then relaunch (launch failed; run 1 result stands), killing the app mid-clip, "Open" on a folder that does not exist, Languages chip with a real dubbed video, Final Cut fields in the campaign view (area D), real YouTube (unverified, needs real network).

## How I ran it
Worktree `/home/user/audit-wt/area-A`, stub root `/tmp/claude-0/audit/stub-A`. I patched only my stub's yt-dlp (audit scaffolding) to log argv and to fake browser probes (`noBrowser`, `browserOk`, `browserDelayMs`). `app2.cjs` is a copy of the launcher that can reuse a user-data dir. Scripts and `lib2.cjs` are in `run-2/scripts/A/`, outputs in `run-2/proof/A/*.txt`. Launches flake under load ("browser closed", retried).

## Run 1 findings
| ID | Run 2 result | Evidence |
|---|---|---|
| A-1 (blocker, every clip 360p) | **fixed**, with control | r2-a1.txt: signed out, sweep finds nothing: footer "at 360p" + pill, clip `requested=360 auth=none`; toast button and pill both open the sign-in page; drop cookies: pill gone, `requested=1080 auth=app`, also for a campaign stored as quality "360" (qualities now null); relaunch with the saved file: `requested=1080`, no pill. r2-a1c.txt: browser signed in: `requested=1080 auth=browser`, no pill; "not a bot" browsers: pill. New edge cases A2-1, A2-2 |
| A-2 quota default | fixed | form default 3, old-shape campaigns show "0 of 3 today", Settings agrees (s11) |
| A-3 folder per campaign | fixed | new campaigns follow `<Clips>/<Name>`; parent Change moves followers; clip landed in `NewParent/<Campaign>` (r2-a10). Name collision A2-4 |
| A-4 wizard | fixed (form A: Name, Clips a day, Extra seconds, Folder). Languages is in the campaign view that opens next, not in the form | r2-a2.txt |
| A-5 rename / folder change | fixed | r2-a4.txt: rename with problems sentences, folder pinned so clips are not orphaned, Change refuses the Data folder |
| A-6 midnight | fixed | s5-rollover.txt: "0 of 3 today" with no interaction |
| A-7 armed delete | fixed (disarms on Back, close, 5 s). Double-click still deletes: A2-5 | r2-a5.txt |
| A-8 end-card buttons | fixed | r2-a7.txt: Open the bank selects Export tab and focuses it |
| A-9 non-video text | fixed on paste and typed+Enter (plain sentence); typing alone shows nothing until Enter | s2-paste.txt |
| A-10 two links | fixed (first link opens) | s2-paste.txt |
| A-11 default folder | partly fixed: now Downloads/Clipr; the "Clipr data" folder is still created beside it for everyone (A2-6) | r2-a2.txt F1 |
| A-12 Space on controls | fixed | s13-keys-drop.txt |
| A-13 cookie errors | fixed (all refusals plain with a fix, 6 MB, wrong site names the real site, perms 600) | r2-a8.txt |
| A-14 disconnect/skip/paste | by design (run 1 verify); dead helpers removed. No Disconnect UI remains | r2-a8.txt |
| A-15 hygiene | fixed (60 char limit, prefs dropped on delete, active id rewritten, quota clamped to 99) | r2-a4/a5, s11 |
| A-16 tip beside wizard | fixed (tip appears after the first campaign exists) | r2-a2.txt |
| A-17 probe wording | partly fixed: expired session reads right; "cookies rotated" still returns no message (no UI shows probes) | r2-a8.txt |

Regressed: none.

## User stories (all in run 2)
1. First run: paste link, form, create "Acme podcast", quota 7, extra 2s: pass (r2-a2).
2. Empty, spaces, 80-char, duplicate (case-insensitive) names refused with sentences; Esc/Cancel leave nothing: pass.
3. Names "A/B", "A:B", "../../etc", emoji: no path escape, but A/B and A:B share a folder: A2-4.
4. Three clips on a quota-2 campaign: counts 1, 2, 3 of 2; extra seconds really applied (sections 3.00-22.00); no "Done for today" in top bar: A2-3.
5. Clip then Undo: count back to 0: pass.
6. Rename a client, change its folder, pick the Data folder: pass.
7. Arm delete, wait, Back, close drawer: stays safe; double-click: A2-5.
8. Midnight with app open; end card at quota; Open the bank / Open a video: pass.
9. Signed-out day: pill, 360 clips, toast, sign in by drop, 1080, relaunch: pass.
10. Cookie refusals (folder, missing, 6 MB, facebook, lookalike, expired, empty, json, binary, spaces, CRLF): pass; tab-to-spaces file is refused as "not a cookies file" (polish, no finding).
11. Session rejected while signed in: A2-1.
12. Slow sweep while cutting right at launch: A2-2.
13. Double Create, Enter twice, reload with form open, stepper bounds, parent folder Change: pass. Form focus: A2-7.
14. Settings toggles persist across relaunch: pass.

## Findings

### A2-1  A rejected saved session misleads the clipper and the pill never returns; next clips go out at 360p
- **Severity**: major
- **Status**: confirmed (YouTube rejection is stubbed; real yt-dlp wording unverified)
- **Steps**: 1. Run `r2-a9c.cjs` (cold profile, drop a valid cookies.txt, so signed in). 2. Stub yt-dlp fails with "Sign in to confirm you're not a bot". 3. Make a clip. 4. Fix the stub, press Clip again, then make another.
- **Expected**: the engine's own sentence (saved session expired, re-import cookies.txt) reaches the clipper, and the footer shows "at 360p" with the pill (A-1 behaviour; CLAUDE.md icp: expects 1080p).
- **Actual**: the row says "YouTube stopped the download. Clipr is updating its download tools and will try once more." and nothing retries; `getSignInSignal` stays `lowQualityWithoutSignIn:false`, footer has no "at 360p" and no pill; the next clips go `requested=360 auth=none`. Only the after-the-fact toast "Downloaded at 360p / Sign in for 1080p" says anything. Direct POST /api/download returns the right 401 text, and the signal still stays false (r2-a9b.txt).
- **Proof**: `run-2/proof/A/r2-a9c.txt`, `r2-a9b.txt`, `session-ended-ui.png`
- **Suspected file**: `src/main/features/engine/services/download/sessionPhase.ts:57` (`signIn.sessionEnded()` has no effect on the signal read by `signInService.ts:13`); `src/renderer/src/features/clips/utils/clipFailure.ts:55`

### A2-2  A clip made in the first seconds after launch goes out at 360p even when the sweep then finds a session
- **Severity**: minor
- **Status**: confirmed
- **Steps**: `r2-a11.cjs` part 3: browser probe succeeds after 3 s; make a clip at once.
- **Expected**: wait for the sweep, or at least not tell the clipper to sign in.
- **Actual**: `requested=360 auth=none`, toast "Downloaded at 360p / Sign in for 1080p", though the sweep ends signed in.
- **Proof**: `run-2/proof/A/r2-a11.txt`
- **Suspected file**: `src/renderer/src/shared/utils/youtubeConnection.ts` (`sweepBrowsers` busy state counts as signed out)

### A2-3  Top bar never becomes "Done for today"; over quota reads "3 of 2 today"
- **Severity**: minor
- **Status**: confirmed
- **Steps**: `r2-a6.cjs`: quota 2, make 2 then 3 clips, bank empty.
- **Expected**: decisions: when the quota is met and the queue is empty the top-bar count becomes "Done for today" (Frost).
- **Actual**: "2 of 2 today", then "3 of 2 today"; "Done for today" only on the end card at video end.
- **Proof**: `run-2/proof/A/r2-a6.txt`, `quota-2of2.png`
- **Suspected file**: `src/renderer/src/modules/layout/components/TopBar.tsx:33-45`

### A2-4  Two campaign names can share one folder
- **Severity**: minor
- **Status**: confirmed
- **Steps**: `r2-a3.cjs`: create "A/B" and "A:B", clip in each.
- **Expected**: icp.md clips stay separate per campaign.
- **Actual**: both map to folder "A-B"; files land mixed ("Stub Video.mp4", "Stub Video 2.mp4").
- **Proof**: `run-2/proof/A/r2-a3.txt`
- **Suspected file**: `src/renderer/src/shared/utils/campaigns.ts:114` (`folderNameOf`), `:162` (name check compares names, not folders)

### A2-5  Double-clicking "Delete campaign" deletes it
- **Severity**: polish
- **Status**: confirmed
- **Steps**: `r2-a5.cjs`: double-click Delete (30 ms gap).
- **Expected**: two deliberate clicks.
- **Actual**: campaign, its prefs gone at once; no undo.
- **Proof**: `run-2/proof/A/r2-a5.txt`
- **Suspected file**: `src/renderer/src/features/settings/components/SettingsDrawer.tsx:41,115`

### A2-6  A "Clipr data" folder is created in Downloads for everyone
- **Severity**: polish
- **Status**: confirmed
- **Steps**: first launch, look at settings.json (`dataDir`) and disk (`/root/Clipr data`).
- **Expected**: only the Clips folder (decisions: Downloads/Clipr).
- **Actual**: second folder created; only the owner exporter uses it.
- **Proof**: `run-2/proof/A/r2-a2.txt` (F1)
- **Suspected file**: `src/main/features/system/services/systemService.ts:40-44`

### A2-7  The new-campaign form does not take focus; typing straight in does nothing
- **Severity**: minor
- **Status**: confirmed
- **Steps**: paste a link on a fresh profile, wait for the form, type without clicking.
- **Expected**: Name focused (it has autoFocus).
- **Actual**: focus sits on the dialog container; the field stays empty.
- **Proof**: `run-2/proof/A/r2-a11.txt`, `r2-a10.txt` (K1)
- **Suspected file**: `src/renderer/src/features/campaigns/components/CampaignForm.tsx` / `shared/components/CentredDialog.tsx` focus handling

### A2-8  "Saved" toast stays until dismissed and covers the footer, including the sign-in pill
- **Severity**: polish
- **Status**: confirmed
- **Steps**: make one clip signed out; try to click the pill.
- **Expected**: pill reachable.
- **Actual**: toast over footer centre for 70+ s; pill click blocked (the toast has its own sign-in button and a close).
- **Proof**: `run-2/proof/A/a1-toast-over-pill.png`
- **Suspected file**: `src/renderer/src/routes/App.tsx:141`

## Unverified (needs real network/Mac/Windows)
Real YouTube sweep, real cookie rejection strings, real browser profiles, native pick dialogs (stubbed), Final Cut/Premiere/CapCut handoff, Downloads folder on real machines (this box has none, falls back to home).

## Passed
A-1 fix with control (above); form validation, quota math, extra seconds applied, undo count, rename/folder pinning, folder refusal, delete disarm, midnight reset, end-card buttons, cookie refusals with plain sentences, cookie file mode 600, session restore on relaunch, settings toggles persist, double-submit safe, 0 page errors in every run.
