### A-5  A campaign cannot be renamed, and its folder cannot be changed from its own settings
- **Severity**: major
- **Status**: confirmed
- **Steps**: create or seed a campaign; chip menu, "<Campaign> settings" (or Settings, Campaigns, Edit). List the controls. (`s6-settings.cjs`)
- **Expected**: decisions-current.md "Campaign form": Name and Folder fields; the brief lists rename as a function.
- **Actual**: the campaign view has only Clips a day (- and +), Extra seconds, Folder with an Open button, Languages (only with dubs), Final Cut group (only with Final Cut ticked) and Delete. No input at all (`inputs in view: []`). A typo in a client name, or a client changing its name, means delete and recreate, which loses its used ranges and bank.
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s6-settings.txt`, screenshot `/mnt/project-files/audit/run-1/proof/A/s6-campaign-view.png`.
- **Suspected file**: `src/renderer/src/features/settings/components/SettingsCampaign.tsx`.

### A-6  The day count goes stale at midnight while the app stays open
- **Severity**: minor
- **Status**: confirmed
- **Steps**:
  1. Seed Acme with quota 3 and two clips made in the last minute before midnight. (`s5-rollover.cjs`; page clock set to 23:59:40)
  2. Fast-forward the page clock 60 s to 00:00:40 the next day. Do nothing else.
  3. Read the top bar; open the chip menu and read its row.
- **Expected**: the count resets to "0 of 3 today" after midnight, and chip, menu and end card agree (inventory section 2).
- **Actual**: top bar still reads "2 of 3 today"; the menu row reads "0 of 3 today". `todayCount()` is computed during render with no timer, and `useDayHost` memoises `made` on the campaign object, so the end card can also keep a stale "Done for today" until something changes the campaign. A clipper who leaves Clipr open overnight starts the next day told the quota is met. Loading at the right times is correct: clips at 23:59 yesterday are excluded, 00:01 today and now are counted, and clips with no `at` (older versions) never count.
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s5-rollover.txt`, screenshot `/mnt/project-files/audit/run-1/proof/A/s5-menu-after-midnight.png`.
- **Suspected file**: `src/renderer/src/modules/layout/components/TopBar.tsx:29`, `src/renderer/src/features/workspace/hooks/useDayHost.ts:32`, `src/renderer/src/shared/utils/campaigns.ts:clipsMadeToday`.

### A-7  "Delete campaign" stays armed after you leave the view
- **Severity**: minor
- **Status**: confirmed
- **Steps**: open a campaign's settings; click "Delete campaign Acme" once (label becomes "Click again to delete Acme"); click Back to the list; click Edit on the same campaign; click Delete once. (`s6-settings.cjs`)
- **Expected**: a two-step delete is two deliberate clicks in one visit.
- **Actual**: the confirm state lives in the drawer and survives Back, so the single click deleted Acme at once. Delete removes the campaign, its used ranges and its bank with no undo. The accessible name stays "Delete campaign Acme" while the text says "Click again", so a screen reader user is not told the state either.
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s6-settings.txt` (`after ONE click following return`).
- **Suspected file**: `src/renderer/src/features/settings/components/SettingsDrawer.tsx:36,78` (`confirming` is never reset on view change or close).

### A-8  Both end-card buttons do nothing
- **Severity**: minor
- **Status**: confirmed
- **Steps**: seed quota 2 with 2 clips made today, let the video end; click "Open the bank". Second launch: quota 3, 0 made; click "Open a video". (`s10-endcard.cjs`)
- **Expected**: decisions-current.md "Next video and Done for today"; the buttons lead somewhere.
- **Actual**: "Done for today" card, counts agree with the chip (2 of 2), but "Open the bank" and "Open a video" change nothing on screen. `PanelHost` passes `onOpenBank: () => {}` and `onOpenVideo: () => {}` ("Not wired yet").
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s10-endcard.txt`, screenshots `/mnt/project-files/audit/run-1/proof/A/s10-endcard-done.png`, `s10-endcard-nothing.png`.
- **Suspected file**: `src/renderer/src/routes/App.tsx:462-464`.

### A-9  Pasting or typing something that is not a video link gives no message, and an old error can stay on screen
- **Severity**: minor
- **Status**: confirmed
- **Steps**:
  1. Fresh profile. Click Paste (clipboard: `https://www.youtube.com/playlist?list=PLabc123`, or a channel link, a vimeo link, `meeting notes: call Dan at 3`, a bare video id). Or type it and press Enter. (`s2-paste.cjs`)
  2. Separately (`s1-urls.cjs`): type a 10,000-character `watch?v=` link (error shows), then type a playlist link or plain words.
- **Expected**: decisions-current.md / the task: "opens workspace or plain error"; the app already has the sentence "That link is not a single video (a channel, playlist or other page). Paste a link to one video."
- **Actual**: no message at all for every non-video text; the text just sits in the box and Enter does nothing. That sentence (`videoUrlProblem`) is only reachable when a video id is found, so it never shows here. After one real failure ("URL must be a YouTube link", the engine's raw validation text for the 10,000-character id) the same sentence stays on screen for every later non-video input.
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s2-paste.txt`, `/mnt/project-files/audit/run-1/proof/A/s1-urls.txt`.
- **Suspected file**: `src/renderer/src/modules/clipper/hooks/useVideoInfoQueries.ts:62` (effect returns when `videoId` is null, error never set or cleared), `src/renderer/src/features/start/hooks/useStartController.ts` (no Enter or no-video handling).

### A-10  Two links pasted together open a nonsense video id
- **Severity**: minor
- **Status**: confirmed
- **Steps**: type or paste `https://youtu.be/aaaaaaaaaaa https://youtu.be/bbbbbbbbbbb` into the cold start box. (`s2-paste.cjs`, "type two links")
- **Expected**: either the first link opens, or a plain "one link at a time" sentence.
- **Actual**: the app requests `https://www.youtube.com/watch?v=aaaaaaaaaaa%2520https%3A` and, with the stub, opens a "video". Real yt-dlp would fail with an unrelated error. (Pasting from a chat or a note with two links is common.)
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s2-paste.txt`.
- **Suspected file**: `src/renderer/src/shared/utils/clip.ts:258` (`extractVideoId` takes `parts[0]` of a path that contains a space).

### A-11  Default Clips folder is Videos/Clipr/Clips, not Downloads/Clipr, and a Data folder is created for everyone
- **Severity**: minor
- **Status**: confirmed
- **Steps**: first launch on a fresh profile; read the folder chip and settings.json. (`s0` output shown in `s12.txt`, "folder chip label")
- **Expected**: decisions-current.md "Default clips folder: Downloads/Clipr".
- **Actual**: chip reads "Clipr/Clips", settings.json has `clipsDir` `<Videos>/Clipr/Clips` (Movies on a Mac) and `dataDir` `<Videos>/Clipr/Data`. The Data folder only does something for the owner channel exporter but is created on disk for every user. The chip's own fallback text says "Downloads/Clipr", so the label and the real path disagree once the folder is unset.
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s12.txt`, screenshot `/mnt/project-files/audit/run-1/proof/A/s12-cold-chip.png`.
- **Suspected file**: `src/main/features/system/services/systemService.ts:34-46` (`app.getPath("videos")`).

### A-12  Space does not press a focused button anywhere in the workspace
- **Severity**: minor
- **Status**: confirmed
- **Steps**: open Settings; focus the "Tell me when the queue finishes" switch (Tab or script focus); press Space, then Enter. (`s13-keys-drop.cjs`)
- **Expected**: CLAUDE.md "anything scrollable needs a keyboard route" and normal keyboard use: Space or Enter presses a focused button or switch.
- **Actual**: Space leaves it unchanged (stays `true`), Enter flips it. The global Space handler in the preview calls `preventDefault` for any target that is not an input, textarea or select, so Space on a switch, a stepper, a wizard button or a menu item does not activate it and instead plays or pauses the video. Enter works, so a keyboard route exists; it is just not the expected one.
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s13.txt`.
- **Suspected file**: `src/renderer/src/features/player/hooks/usePreviewEffects.ts:34-37` (`typing()` ignores buttons) and `:96`.

### A-13  Cookie import: raw system errors, inconsistent size rule, and a wrong-site sentence that names google.com
- **Severity**: minor
- **Status**: confirmed
- **Steps**: Help, Sign in for 1080p (open it via the pill). Choose a file and pick a folder, or a file that no longer exists; pick a 6 MB file; drop a cookies file from facebook.com. (`s14-choose-probe.cjs`, `s4-signin.cjs`)
- **Expected**: plain-sentence errors with a next step (brief "errors"; the page itself says "A refused file says why ... then the fix").
- **Actual**: a folder shows "EISDIR: illegal operation on a directory, read" and a missing file "ENOENT: no such file or directory, open '/tmp/...'" as the reason. A 6 MB file is accepted by the picker, while the same file dropped is refused as too large (the picker path has no cap, the text path caps at 5 MB). A cookies file from facebook.com, or `notyoutube.com`, is refused as "That file was made on google.com, not youtube.com", which is false for it.
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s14-choose-probe.txt`, `/mnt/project-files/audit/run-1/proof/A/s4-signin.txt`.
- **Suspected file**: `src/main/features/youtube/services/youtubeSession.ts:90-100` (`importCookieFile`), `src/main/features/youtube/services/cookieFile.ts:49` (wrong-site message), `src/main/ipc/youtubeHandlers.ts:46` (5 MB cap only on text).

### A-14  No way to disconnect, skip, or paste cookie text; the helpers exist but nothing calls them
- **Severity**: minor
- **Status**: confirmed
- **Steps**: import a valid cookies.txt (s14), then list every button on the sign-in page: `Back to Help`, `Close Help`, `Choose a cookies file`. Search the renderer for callers of `signOut`, `continueSignedOut`, `sweepBrowsers`, `importDroppedCookies`, `importCookies`, `checkBrowserConnection`, `resumeSignIn`: none outside the module and its tests.
- **Expected**: inventory 3.A: "browser sweep, cookies.txt pick/drop/paste, probe, disconnect, skip".
- **Actual**: once signed in the page only says "Signed in. Clips will come down at full quality."; there is no Disconnect (the stored `yt-cookies.txt` can only be replaced by another file, or removed by hand), no "Skip" (the `signInSkipped` setting is only written by dead code) and no paste-text box. The probe states (below) are not shown anywhere either.
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s14-choose-probe.txt` (`buttons on sign-in page after success`).
- **Suspected file**: `src/renderer/src/shared/utils/youtubeConnection.ts:589,742`, `src/renderer/src/features/help/components/HelpSignIn.tsx`.

### A-15  Small data-hygiene gaps
- **Severity**: polish
- **Status**: confirmed
- **Steps**: `s8-wizard-names.cjs`, `s6-settings.cjs`, `s11-oldshape.cjs`.
- **Expected**: tidy state.
- **Actual**: (a) campaign names have no length limit (400 characters accepted; the chip truncates, the Settings row and Final Cut event name would carry it); (b) deleting a campaign leaves its `campaignPrefs` entry and the open tab's `campaignId` behind; (c) a seeded `dailyQuota` of 1e9 shows "1000000000 clips a day" although the stepper stops at 99; (d) `activeCampaign` can keep pointing at a deleted id (the app resolves to the first campaign without rewriting it).
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s8-wizard-names.txt`, `s6-settings.txt`, `s11-oldshape.txt`.
- **Suspected file**: `src/renderer/src/features/campaigns/hooks/CampaignContext.tsx:166` (`remove`), `src/renderer/src/features/settings/hooks/useSettingsState.ts`.

### A-16  A tip card appears beside the new-campaign wizard on a first run
- **Severity**: polish
- **Status**: confirmed (the rule's intent belongs to helper F)
- **Steps**: fresh profile (`s3-campaign-wizard.cjs`), paste a link.
- **Expected**: decisions-current.md "Tips ... never on first launch".
- **Actual**: the first video open on a brand-new profile shows "1 of 3, Press I where the clip should start" at the same time as the modal "New campaign" wizard.
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s3-first-open.png`.
- **Suspected file**: tips state seeding (`clipper.tips.on` default), see helper F.

