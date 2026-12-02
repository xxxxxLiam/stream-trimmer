# Brief: Renderer: Start, Settings and Help — audit run 1 fixes (part 3: 1080p sign-in route, campaigns)

Owner: **Renderer: Start, Settings and Help** (same rules as parts 1 and 2). **Do group 1 first: it is the audit's only blocker.**

Evidence: `docs/audit/run-1/areas/area-a/index.md`, re-check `verify/A.md` (root-cause lines unchanged on rebuild/canvas up to 7ff9b05; some have moved), scripts `scripts/verify-A/`, proof `proof/verify-A/`. Renderer paths under `src/renderer/src/`, lines at 49c9a21.

**Files you own for this part:** `youtubeConnection.ts` (and its hooks), `useQualityRulesEffects.ts`, the quality wiring in `routes/App.tsx` (`:233`, `:304-314`, `:541-542` at 49c9a21), `features/campaigns/**`, `features/settings/**`, `features/help/**` sign-in page, `shared/utils/campaigns.ts`. The midnight refresh in `TopBar.tsx` is with Shell and panels; the default folder path and the 4K cap are with the Engine.

## 1. Every clip comes out at 360p and nothing leads to the fix (A-1, BLOCKER)
Signed out, the engine refuses MP4 above 360p (deliberate), so the app asks for 360. The intended route (workspace-decisions.md, 24 Nov sign-in cards): Clipr silently uses the browser's YouTube sign-in; only if none works, the footer shows "at 360p" and a **Sign in for 1080p** pill that opens Help on the sign-in page. Today `sweepBrowsers` (`youtubeConnection.ts:667`) has no caller and `reportBrowserSignIn` is never called, so the signal (`src/main/shared/utils/signInSignal.ts:24`) never reports "low", the footer (`App.tsx:233,541-542`) never shows the pill, and people signed in to Chrome aren't picked up. Worse, the held 360 is written back into the active campaign (`useQualityRulesEffects.ts:26-30`, `App.tsx:304-314`, `CampaignWizard.tsx:146`) and stays after sign-in (`requested=360 auth=app`).
Fix:
- Run the browser sweep at launch (and after the Help sign-in page's action), report the result, and drive the footer pill from it.
- Quality is never stored per campaign (decisions-current.md: "No format or quality choice anywhere: MP4 at 1080p, or the highest the video has below that"). Drop the campaign `quality`/`format` fields, ignore them in old settings (migrate away), and let each request ask for 1080 when signed in and the best allowed when not.
- The "Downloaded at 360p." toast says why and offers the same Sign in for 1080p action.
- Not verifiable against real YouTube here; say so in the PR.

## 2. Campaign data (A-2, A-3, A-4 major; A-7 major; A-5 minor)
- **A-2** Campaigns from the wizard or the chip menu have no `dailyQuota` (`CampaignWizard.tsx:139-149`, `campaigns.ts:155-176`), so no "N of M today", while Settings shows "3" (`SettingsDrawer.tsx:54`, `useSettingsController.ts:63`). Fix: every campaign has Clips a day (default 3, the value Settings shows), set in the form; old campaigns without one get the default.
- **A-3** No folder per campaign is made, and new campaigns inherit the active one's folder (`CampaignContext.tsx:191`); Settings > Clips folder > Change moves only the active campaign plus the global default (`:238-247`), and Settings shows the global one (`useSettingsController.ts:80-81`). Spec (decisions-current.md "Settings"): the Clips folder holds a folder per campaign. Fix: Clips folder is the parent; each campaign's folder is `<Clips folder>/<campaign name>` unless the campaign sets its own in its form; Change moves the parent for every campaign that hasn't chosen its own.
- **A-4** The wizard is the old pre-rebuild form (length band, MP3/MP4, research folder, "each tab" copy; `CampaignWizard.tsx:86-92,214`, legacy `CampaignMenu.tsx:80-221`). Fix: the wizard is the campaign form A (decisions-current.md "Campaign form": Name, Clips a day, Extra seconds 0/1/2, Folder, Languages when the video has dubs, Final Cut fields when Final Cut is the destination). Delete the legacy form.
- **A-7** "Delete campaign" stays armed after leaving the view, even across Esc and reopen; one later click deleted the campaign, its ranges and its bank (`SettingsDrawer.tsx:41,75-80`). Fix: disarm on leaving the view or after a few seconds; the accessible name says "Click again to delete <name>" while armed. Consider the 8 s Undo used elsewhere.
- **A-5** A campaign can't be renamed and its folder can't be changed from its own view (`SettingsCampaign.tsx`). Covered by the form in A-4.

## 3. Smaller (A-9, A-10, A-12, A-13, A-15, A-16 minor/polish; A-14 polish)
See `areas/A.md` for steps and files: A-9 non-video text in the cold-start box gets no message and a stale engine error stays; A-10 two pasted links open a garbage id; A-12 Space doesn't press a focused button or switch (the global play/pause handler swallows it — only handle Space when focus is not on a control); A-13 cookie picker errors show raw OS text, only the drop path has the 5 MB cap, a non-YouTube cookie file is refused with the wrong domain; A-15 name length limit and leftover `campaignPrefs` after delete; A-16 a tip card beside the first-run wizard (tips never on first launch); A-14 remove the dead sign-in helpers.

## Definition of done
- A-1 first, then the rest. Re-running `scripts/verify-A/v-a1-quality.cjs` shows the pill when signed out, `best`/1080 requested when signed in, and no `quality` in any campaign; `v-campaigns.cjs` shows quotas, per-campaign folders, the new form and a safe delete.
- A renderer test per fix, each with a **negative control** (revert, fail, restore), listed in the PR body. PR into `rebuild/canvas` with `[skip release]`.
- Reply to Planning: Full functional audit with the PR link when done.
