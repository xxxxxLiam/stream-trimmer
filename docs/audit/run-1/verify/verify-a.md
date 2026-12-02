# Verify, area A (first run, start, settings, campaigns, sign-in): run 1

This check was done by the quality-check helper. It used worktree `/home/user/audit-wt/area-A` at 49c9a21, the audited commit, with no pull. I checked that `node_modules/electron/dist/resources/bin` is a symlink to `/tmp/claude-0/audit/stub-A/resources/bin`. I read the area helper's `lib.cjs`, s3, s4, s5, s6, s7, s9 and s10, then wrote my own scripts with their own launcher (`vlib.cjs`). I ran one app instance at a time, and every run had 0 page errors. No product code was changed.

For "changed since", I ran `git fetch origin rebuild/canvas`. That gave FETCH_HEAD = **7ff9b05**, which contains PRs #77, #79, #82 and #83. I then diffed it against 49c9a21 for every root-cause file. #81 does not appear as a merge in `49c9a21..FETCH_HEAD`.

To re-run a script, go to the worktree and run `PATH=/tmp/claude-0/realbin:$PATH xvfb-run -a --server-args="-screen 0 1440x900x24" node /mnt/project-files/audit/run-1/scripts/verify-A/<script>`. Captured output and screenshots are in `/mnt/project-files/audit/run-1/proof/verify-A/`.

| ID | Verdict | Final severity | Root cause (file:line at 49c9a21) | Owner | Changed since 49c9a21? | Proof |
|---|---|---|---|---|---|---|
| A-1 | CONFIRMED, and worse than reported | major -> **blocker** | Nothing ever runs the browser sweep: `src/renderer/src/shared/utils/youtubeConnection.ts:667` (`sweepBrowsers`, no caller) and the `reportBrowserSignIn` IPC (never called), so `src/main/shared/utils/signInSignal.ts:24` stays "unknown = not low". The footer reads only that signal: `src/renderer/src/routes/App.tsx:233,541-542`. Sticky 360: `src/renderer/src/modules/clipper/hooks/useQualityRulesEffects.ts:26-30` with `youtubeConnection.ts:150-154`, written into the campaign by `App.tsx:304-314` and `CampaignWizard.tsx:146` | renderer (main signal works as designed) | No. All files unchanged except App.tsx, where only other lines changed; the same code is now at App.tsx:244, 553-554, 315-325 | scripts/verify-A/v-a1-quality.cjs; proof/verify-A/v-a1-quality.txt, A-1-signed-out-footer.png, A-1-after-signed-out-clip.png, A-1-signed-in-nova.png |
| A-2 | CONFIRMED | major (kept) | `src/renderer/src/features/campaigns/components/CampaignWizard.tsx:139-149` (create sets no `dailyQuota`), and `src/renderer/src/shared/utils/campaigns.ts:155-176` (`createCampaign` has no quota default), against `src/renderer/src/features/settings/components/SettingsDrawer.tsx:54` and `features/settings/hooks/useSettingsController.ts:63` (they show `DEFAULT_DAILY_QUOTA` 3 as if it were set) | renderer | No. campaigns.ts and SettingsDrawer.tsx changed, but only the Final Cut look and editor lines | v-campaigns.cjs; v-campaigns.txt, A-2-after-create-topbar.png, A-2-settings-claims-3-a-day.png |
| A-3 | CONFIRMED | major (kept) | `src/renderer/src/features/campaigns/hooks/CampaignContext.tsx:191` (a new campaign takes the shared default folder, and no campaign subfolder is made) and `:238-247` (`setClipsDir` repoints only the active campaign and rewrites the global default). The Settings row shows the global default: `features/settings/hooks/useSettingsController.ts:80-81` | renderer | No. CampaignContext.tsx changed only at :44, :133 and :195 (Final Cut look) | v-campaigns.cjs; v-campaigns.txt, A-3-settings-vs-footer-acme.png |
| A-4 | CONFIRMED | major (kept) | `src/renderer/src/features/campaigns/components/CampaignWizard.tsx:86-92` (steps name/clips/data/length/format) and `:214` (MP4/MP3 select). Legacy `CampaignForm` at `CampaignMenu.tsx:80-221` | renderer | No | v-campaigns.cjs; v-campaigns.txt, A-4-wizard-step1.png, A-4-wizard-step1-last-step.png |
| A-5 | CONFIRMED | major -> **minor** | `src/renderer/src/features/settings/components/SettingsCampaign.tsx` (no name input; the folder row only has Open) | renderer | No | v-campaigns.cjs; v-campaigns.txt, A-5-campaign-view.png |
| A-6 | CONFIRMED (spot check) | minor | `src/renderer/src/modules/layout/components/TopBar.tsx:33` (`todayCount(active)` during render, with no midnight timer) and `src/renderer/src/features/workspace/hooks/useDayHost.ts:28-37` (memo keyed on the campaign object) | renderer | No | v-a6-rollover.cjs; v-a6.txt, A-6-after-midnight-menu-vs-topbar.png |
| A-7 | CONFIRMED, and worse than reported | minor -> **major** | `src/renderer/src/features/settings/components/SettingsDrawer.tsx:41` (`confirming` state of a drawer that stays mounted; it is never reset on view change or close) and `:75-80` | renderer | No (now :41 and :76-78) | v-campaigns.cjs; v-campaigns.txt, A-7-deleted-by-one-click.png |
| A-8 | CONFIRMED (spot check) | minor | `src/renderer/src/routes/App.tsx:464-465` (`onOpenBank: () => {}`, `onOpenVideo: () => {}`, "Not wired yet") | renderer | No (now App.tsx:475-476) | v-spot.cjs; v-spot.txt, A-8-endcard-after-clicks.png |
| A-11 | CONFIRMED (spot check) | minor | `src/main/features/system/services/systemService.ts:36-40` (`app.getPath("videos")/Clipr/Clips` and `/Data`, both created on disk) | main | No | v-campaigns.cjs (first line); v-campaigns.txt |
| A-14 | FALSE ALARM as a missing feature (dead code only) | minor -> **polish** | Unused exports in `src/renderer/src/shared/utils/youtubeConnection.ts:494,554,589,742,749,755` (`importCookies`, `importDroppedCookies`, `signOut`, `continueSignedOut`, `resumeSignIn`, `checkBrowserConnection`). The sweep's missing caller is part of A-1 | renderer | No | v-spot.cjs; v-spot.txt, A-14-signed-in-page.png |

## Notes

**A-1: blocker.**
- **What quality is requested.** The renderer starts at `"best"` (`useClipperController.ts:41`). While signed out, `signedOutQuality` holds it at `"360"`. This is deliberate, from the AF2-2 comment: the engine refuses an MP4 request above 360 with no session. I proved this directly. A POST to `/api/download` with quality 1080 and no cookies returns **401 YOUTUBE_AUTH_REQUIRED** ("YouTube serves higher formats only to signed-in requests").
- **Signed-out run.** The signed-out clip logged `requested=360 ... auth=none`, although the campaign was seeded `"best"`.
- **Signed-in run.** After I dropped a valid cookies.txt, the same campaign logged `requested=best ... auth=app`.
- **Not a stub artefact.** The stub's info advertises formats 18 (360p), 137 (1080p) and 140. The 360 request is the app's own choice. Only `delivered=360` comes from the stub, because the fixture file is 640x360.
- **Where "360" in the campaign comes from.** `App.tsx:304-314` writes the clipper's held quality back into the active campaign. It happened at launch: the seeded `Acme: best` became `Acme: 360` with no user action. The wizard also captures it at create time (`CampaignWizard.tsx:146`, so new campaigns store `"360"`).
- **The 360 sticks after sign-in.** After signing in, a campaign stored as `"360"` keeps requesting 360. In the script, I switched to Nova while signed in and got `requested=360 ... auth=app`. `held` is null for a value that is already 360, so nothing restores it. There is no quality control anywhere in the UI to undo it.
  - A clipper who uses the app signed out and later signs in keeps getting 360p on every campaign that was active while they were signed out.
  - Only the campaign that is active at the moment of sign-in recovers, and only within that session.
- **The intended route** (workspace-decisions.md, "Sign-in ask placement" and "'Sign in for 1080p' opens"):
  1. Clipr silently uses the browser's YouTube sign-in.
  2. Only when none is found does the footer show "at 360p" and a "Sign in for 1080p" pill.
  3. The pill opens Help on the sign-in page.
  4. There is no Settings row, and help-content-plan.md's five questions do not include sign-in, so Help has no row for it by design.
- **How the route is broken.** The sweep never runs and nothing reports to main. So `lowQualityWithoutSignIn` stays false, the pill never shows, and the only door to the sign-in page is closed. I reached that page only by forcing the IPC signal.
  - The renderer already has `signInNotice()` (at360 whenever signed out), but the footer does not use it.
  - Users who are signed in to Chrome are not picked up either, because browser cookies are never tried.
- **What the user does see.** After each clip, a toast says "Downloaded at 360p." It gives no reason and no fix. So "never told" in A-1 is slightly overstated.
- **Why blocker.** Every clip for every user is capped at 360p by the app itself, whatever YouTube would serve. A 360p source cropped to vertical cannot be delivered to a client. No UI route leads to the fix. Whether 1080p really arrives once signed in is **not verified against real YouTube**.
- **New, likely (code reading only):** the signed-in request is `"best"`, and the `best` ladder in `src/main/features/engine/services/download/ytdlpOptions.ts:65-74` has no height cap. A 4K source would come down at 2160p, not "1080p, or the highest below" (decisions-current.md). The engine's own default is `"1080"` (`schemas.ts:73`), but the renderer never sends it. Suggested severity: minor.
- **Harness artefact, not a finding:** after the forced signal, the footer kept "at 360p" and the pill while signed in. That is only because I pushed the signal to the renderer behind main's back. Main's own state did not change, so it never published a reset.

**A-2.**
- **What I reproduced:** on a fresh profile, I created a campaign through the first-run wizard and a second one from the chip menu. Neither stores `dailyQuota`, and `#ui-today-count` is absent. Settings > Campaigns says "3 clips a day", and the campaign view stepper also shows 3.
- **Workaround:** press the stepper (set it to anything) and the quota becomes real. But nothing tells the clipper to, because the screen already shows 3.
- **Why major:** "2 of 3 today" and Done for today are the campaign-day loop in decisions-current.md, and the main first-run path never sets the quota.
- **Fix:** default `dailyQuota` in `createCampaign` (campaigns.ts), not in each caller.

**A-3.**
- **What I reproduced:** both wizard-made campaigns got `/root/Videos/Clipr/Clips`, and no campaign subfolder was created (the folder stays empty). Settings > Clips folder > Change, with Nova active, repointed Nova and the global default only.
- **After switching to Acme:** the footer says `/root/Videos/Clipr/Clips` (Acme's real folder), while Settings > Clips folder shows `audit/vpicked-A`. Settings misreports where the active campaign's clips go, and it says "A folder per campaign is made inside it", which is untrue.
- **Workaround:** choose a folder in wizard step 2. That makes it borderline, but I kept major: by default, clips for different clients mix, against icp.md and decisions-current.md ("campaign folders inside").

**A-4.**
- **What I reproduced:** the wizard is four steps: name, folder, length band, MP4/MP3. Step 1 still says "so each tab can stay on one client". There is no Clips a day, no Extra seconds and no Languages.
- **Worse than reported, from code reading:** format is set only in this wizard. `FormatQualityFields` is not rendered anywhere, and the only other `setFormat` is the campaign switch in App.tsx. A campaign created as MP3 therefore stays audio-only forever, with no way back except delete and recreate, which loses its ranges and bank.
- **Why major:** that trap, plus the missing quota field that causes A-2.

**A-5: lowered to minor.**
- **What I reproduced:** the campaign view has no input at all.
- **Why minor:**
  - The folder can still be changed, with the campaign active, through the footer folder button or Settings > Clips folder.
  - A wrong name is survivable, because clips still land and count correctly.
  - It matters for the decided Name and Folder fields, but it does not cost clips per hour.

**A-6.**
- **What I reproduced:** with the page clock at 23:59:40 and 2 of 3 made, I fast-forwarded to 00:01:42. The top bar still shows "2 of 3 today", while the chip menu row shows "0 of 3 today", even with the menu open.
- **What loads correctly:** counts read at load are correct, as the helper found.

**A-7: raised to major.**
- **What I reproduced:** I clicked "Delete campaign Acme" once, and the button text became "Click again to delete Acme". Its aria-label stayed "Delete campaign Acme". I then **closed the whole Settings drawer with Esc**, waited 3 s, and reopened it through the chip menu's "Acme settings". It was still armed, and one click deleted Acme.
- **Why the state survives:** the drawer stays mounted, so the confirm state lasts for the whole session.
- **What is lost:** the campaign, its used ranges and its bank are removed with no undo, which is irreversible data loss from one click.
- **Why not blocker:** the visible label does warn sighted users. Screen-reader users get the stale "Delete campaign Acme".

**A-8.**
- **What I reproduced:** at quota 2 of 2, the end card offers "Open the bank". Clicking it leaves the page unchanged (identical DOM), with focus staying on the button.
- **Code:** both callbacks are no-ops at App.tsx:464-465.
- **Why minor:** the counts are right, and only the next step is dead.

**A-11.**
- **What I reproduced:** on a fresh profile, `clipsDir=/root/Videos/Clipr/Clips` and `dataDir=/root/Videos/Clipr/Data`, against decisions-current.md and flow-first-run-decisions.md ("Downloads/Clipr").
- **Owner:** main (systemService.ts).

**A-14: false alarm as a missing feature.**
- **What is wanted:** the inventory row lists the functions the code exports, but the approved sign-in cards (workspace-decisions.md, 24 Nov) are what count. They are the silent browser sign-in, the footer pill, and Help's drop zone with "choose a file". They explicitly drop the in-app login, the Remember tick and the success screen. They have no Skip (there is no prompt to skip), no paste box and no Settings or account row.
- **What I saw:** signed in, the page shows "Signed in. Clips will come down at full quality." with Back, Close and Choose a cookies file. That matches "success = the footer's at 360p and pill disappear".
- **What remains:**
  - Dead exports to delete or wire (polish).
  - The sweep, which is A-1's root cause.
- **Open question for Liam, not a defect:** there is no Disconnect. The stored cookie can only be replaced by another file.
