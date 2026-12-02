# Area A audit: first run, start, settings, campaigns, sign-in

Branch `rebuild/canvas` at `49c9a21` (14.0.0). Helper A. No product code changed.

## Scope covered

Inventory 3.A in full: cold start (Paste button, Ctrl V, copied-link offer, typed links, odd and bad links), the folder chip and Clips folder, campaign wizard and campaign view, campaign chip menu and switching mid-task, quota "N of M today", Done for today and the end card, day rollover, Settings drawer (notifications, auto-update, absence of Editor, quality and crash rows), YouTube sign-in surfaces (cookies.txt by drop and by the native picker, valid, expired, malformed, huge and non-YouTube files, probe states, disconnect, skip), and old-shape and damaged `settings.json`. The Final Cut fields were checked only for appearing and hiding with the Clip-menu destination (helper D owns their content).

## How I ran it

Worktree `/home/user/audit-wt/area-A`, stub root `/tmp/claude-0/audit/stub-A` (fake yt-dlp, real ffmpeg and deno), one app instance at a time under `xvfb-run` at 1440x900. Every script is in `/mnt/project-files/audit/run-1/scripts/A/` (`lib.cjs` is the shared launcher; `s1`..`s15` are the stories) and re-runs from the worktree with `xvfb-run -a --server-args="-screen 0 1440x900x24" node <script>`. Captured output of each run is in `/mnt/project-files/audit/run-1/proof/A/<script>.txt`. The native folder and file pickers were replaced inside the main process (`dialog.showOpenDialog`) because there is no desktop here. The day-rollover story used Playwright's page clock (`clock.install` and `fastForward`). `launch` retries when Electron occasionally closes during start-up (about 1 launch in 4 under load; a harness flake, not logged as a product finding).

## User stories

1. **First launch, paste a link from the clipboard.** Clipboard holds a youtu.be link; the "Use the link you copied?" card shows; Ctrl V opens the video (also with focus on the heading). Pass. (s12)
2. **First launch, then no campaign.** Open a video on a fresh profile: a modal "New campaign" wizard appears, "Not now" leaves everything alone. Pass for dismissal. The wizard shape is wrong: A-4. The top bar shows no chip until a campaign exists, as decided. (s3)
3. **Clipper pastes the wrong thing.** Playlist, channel, vimeo link, plain words, a bare id, emoji, 10,000 characters, two links, `javascript:` and `file:` text, by typing, Enter and the Paste button. Fail: silence or a stale or odd message. A-9, A-10. (s1, s2)
4. **Odd-but-valid YouTube links.** shorts, youtu.be with `?t=`, `watch?v=..&list=..&t=1h2m`, m.youtube.com, no scheme, trailing newline: all open the right video with the playlist part stripped and the time kept. Pass. (s2)
5. **Create the first campaign, then look at the day count.** Wizard from the first-run prompt: campaign exists but no "N of M today" shows, while Settings says "3 clips a day". Fail: A-2. (s3)
6. **Name the campaigns.** Duplicate and case or space variants are refused, blank refused; 400 characters, emoji, Arabic, `<b>`, `../../etc`, "0" and "-1" are accepted and shown safely. Pass, with a polish note (A-15). (s8)
7. **Two clients, two folders.** Change the Clips folder in Settings with two campaigns; new campaigns inherit the active one's folder. Fail: A-3. (s7, s8)
8. **Rename a client / edit its folder.** There is no field to do either. Fail: A-5. (s6)
9. **Switch client while a clip is being made.** A cut started under Acme, switch to Nova while it runs: the clip lands in Acme's folder, counts for Acme (1 of 3), Nova stays 0 of 2. Pass. (s9)
10. **Hit the quota and finish the video.** 2 of 2 made: top bar and end card both say 2 of 2 and "Done for today". Counts agree. Its buttons do nothing: A-8. (s10)
11. **Leave the app open past midnight.** Top bar keeps "2 of 3 today" after midnight while the campaign menu says "0 of 3 today". Fail: A-6. Clips seeded 23:59 yesterday, 00:01 today, now and with no timestamp count correctly at load (2 of 3). (s5)
12. **Delete a client.** Delete the active campaign: next one becomes active, folder and chip follow, bank for it is removed. Delete the last one: first-run wizard returns. Two-click confirm stays armed after leaving the view: A-7. (s6)
13. **Upgrade from an older version.** Campaigns with only id and name, active id pointing at a deleted campaign, garbage types, negative and huge quotas, old crash and editor keys in appPrefs: app boots every time, no page errors, defaults applied. Pass, with A-2 (phantom quota) and a polish note (A-15). (s11)
14. **Settings toggles.** Both switches flip, persist (`appPrefs.notifyQueueDone`, `autoUpdate`) and Esc closes the drawer; Enter toggles but Space does not: A-12. No Editor, quality or crash rows. Pass otherwise. (s12, s13)
15. **A signed-out clipper wants 1080p.** No pill, no "at 360p", no route to the sign-in page, and the cut is 360p. Fail: A-1. (s4, s9)
16. **Import a cookies.txt.** Dropped: valid, HttpOnly, session cookies, CRLF and 4 MB files sign in; expired, signed-out, wrong-site, JSON, empty, garbage, space-separated, 6 MB and binary files are refused with a reason and a fix. Picker: cancel is quiet; a folder or missing file shows raw OS errors (A-13). Pass for the checking rules. (s4, s14)

## Findings

### A-1  A signed-out clipper is never told clips are 360p and cannot reach the sign-in page
- **Severity**: major
- **Status**: confirmed
- **Steps**:
  1. Fresh profile, no cookies.txt (`xvfb-run ... node scripts/A/s4-signin.cjs`).
  2. Paste a YouTube link; the video opens. Wait 3 s.
  3. Look at the bottom bar and open Help.
  4. Make a clip (s9 does: the engine log reads `requested=360 delivered=360 ... auth=none`).
- **Expected**: decisions-current.md "Help ... sign in"; HelpSignIn.tsx and signInNotice() say "at 360p" shows whenever requests go out signed out and a "Sign in for 1080p" pill leads to the page. icp.md: a clipper expects 1080p clips.
- **Actual**: `getSignInSignal()` returns `lowQualityWithoutSignIn:false` for a fresh signed-out profile, so no "at 360p" and no pill. The only entry to the sign-in page is that pill (Help has no sign-in row; five questions plus shortcuts, report, about). The renderer holds the quality at 360 anyway (`signedOutQuality`, and it writes "360" into the campaign: `"quality":"360"` in settings.json), so every clip comes out at 360p with no explanation. The signal only turns true after YouTube ends a session mid-download. `reportBrowserSignIn` (IPC `signin:reportBrowser`) is never called by the renderer, and the browser sweep that was meant to call it (`sweepBrowsers`) has no caller.
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s4-signin.txt` (first lines), `/mnt/project-files/audit/run-1/proof/A/s9-switch.txt` (`requested=360`), screenshot `/mnt/project-files/audit/run-1/proof/A/s4-signedout-footer.png`, scripts `s4-signin.cjs`, `s9-switch.cjs`.
- **Suspected file**: `src/main/shared/utils/signInSignal.ts:23` (null sweep counts as "not low"), `src/renderer/src/modules/layout/hooks/useSignInSignalEffects.ts`, `src/renderer/src/shared/utils/youtubeConnection.ts:667` (`sweepBrowsers` unused), `src/renderer/src/features/help/components/HelpDrawer.tsx` (no sign-in entry). Whether 1080p works once signed in is **unverified (needs real YouTube)**.

### A-2  New campaigns have no daily quota, so no "N of M today", while Settings claims "3 clips a day"
- **Severity**: major
- **Status**: confirmed
- **Steps**:
  1. Fresh profile; paste a link; the "New campaign" wizard opens; type a name and click through to "Create campaign" (or create from the chip menu's "New campaign"). (`s3-campaign-wizard.cjs`)
  2. Look at the top bar: chip "Acme podcast", no count.
  3. Settings, Campaigns: row reads "3 clips a day · 1s extra at both ends".
  Same with a campaign that came from an older settings.json with no `dailyQuota` (`s11-oldshape.cjs`, "minimal campaigns").
- **Expected**: decisions-current.md "Campaign day": per campaign quota, "2 of 3 today", then Done for today. Quota counts must agree across chip, end card and Settings (inventory section 2).
- **Actual**: the stored campaign has no `dailyQuota` (settings.json shows none). The chip, the menu rows and the end card treat it as no quota ("Video finished", no "Done for today"). Settings shows `DEFAULT_DAILY_QUOTA` (3) as if it were set. Only the Settings drawer's own "Add campaign" writes 3. The first-run prompt and the chip menu's "New campaign" never do, so the main first-run path yields a campaign with no quota. The clipper's whole day is measured against a number that is shown in Settings and not applied.
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s3-campaign-wizard.txt`, `/mnt/project-files/audit/run-1/proof/A/s11-oldshape.txt`, screenshot `/mnt/project-files/audit/run-1/proof/A/s3-after-create.png`.
- **Suspected file**: `src/renderer/src/features/settings/components/SettingsDrawer.tsx:75` (`campaign.dailyQuota ?? DEFAULT_DAILY_QUOTA`), `src/renderer/src/features/campaigns/components/CampaignMenu.tsx:300` and `CampaignStart.tsx:31` (no quota set on create), `src/renderer/src/shared/utils/campaigns.ts:155` (`createCampaign`).

### A-3  Campaigns share one clips folder; no per-campaign folder is made, and Settings "Change" only repoints the active campaign
- **Severity**: major
- **Status**: confirmed
- **Steps**:
  1. Seed two campaigns (Acme, Nova) with their own folders (or create several through the wizard). (`s7-folders.cjs`, `s8-wizard-names.cjs`)
  2. Wizard-created campaigns: every new campaign gets the folder of whichever campaign is active (s8: ten campaigns, one folder `.../clips-A/Acme`). On a fresh profile all campaigns get the one default Clips folder.
  3. Settings, Clips folder, Change: pick a new folder with Acme active.
  4. Switch to Nova; open Settings, Clips folder again.
- **Expected**: decisions-current.md "Default clips folder: Downloads/Clipr, with campaign folders inside"; SettingsFolder.tsx text "A folder per campaign is made inside it"; icp.md "clips must stay separate per campaign".
- **Actual**: no campaign subfolder is ever created or used (campaign names are not used in any path). After step 3 settings.json holds `clipsDir` = new folder for Acme and the global default, while Nova keeps its old folder (`Nova=/tmp/.../clips-A/Nova`). Settings then shows the new folder with Nova active while the footer chip shows Nova's own old one. Clips from different clients land together by default, and the "Clips folder" setting is not one setting.
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s7-folders.txt`, `/mnt/project-files/audit/run-1/proof/A/s8-wizard-names.txt` (`folders:` line), screenshot `/mnt/project-files/audit/run-1/proof/A/s7-nova-settings-folder.png`.
- **Suspected file**: `src/renderer/src/features/campaigns/hooks/CampaignContext.tsx:223` (`setClipsDir` updates the active campaign), `:200` (`create` inherits `folders.clipsDir`), `src/renderer/src/features/campaigns/components/CampaignWizard.tsx:91`.

### A-4  The campaign wizard is the pre-rebuild form
- **Severity**: major
- **Status**: confirmed
- **Steps**: open the wizard from the first-run prompt, the chip menu or Settings, Campaigns, Add campaign. (`s3-campaign-wizard.cjs`)
- **Expected**: decisions-current.md "Campaign form": Name, Clips a day, Extra seconds (0/1/2 s), Folder, Languages when the video has dubs. No format or quality choice anywhere (MP4 at 1080p or highest below). Settings.dc campaign view.
- **Actual**: four steps: name, "Where should finished clips go?", "How long should clips be?" (three seconds fields: aim for at least, at most, never longer than) and "Video or audio only?" (MP4 or MP3). No clips a day, no extra seconds, no languages. The MP3 option contradicts "no format choice". The first step's text still says "so each tab can stay on one client" (tabs were removed). A "Research folder" step appears on owner builds. The length band and clip-id pattern it stores are not used anywhere visible in the new UI. A legacy inline form (`CampaignForm` with the same old fields) is still in `CampaignMenu.tsx`, reachable only when `onOpenSettings` is absent.
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s3-campaign-wizard.txt` (step titles), screenshot `/mnt/project-files/audit/run-1/proof/A/s3-wizard-step.png`.
- **Suspected file**: `src/renderer/src/features/campaigns/components/CampaignWizard.tsx:25-45,150-215`, `CampaignMenu.tsx:80-200`.

