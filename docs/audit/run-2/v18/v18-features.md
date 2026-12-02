# v18-features: audit of today's non-timeline features on v18.0.0 (fbc1499)

Helper: v18-features. Worktree `/home/user/audit-wt/v18-features`. No product code changed, nothing pushed.
Scripts: `run-2/v18/scripts/v18-features/`. Proof: `run-2/v18/proof/v18-features/`. Not verified against real YouTube (stub yt-dlp, real ffmpeg).
Launch note: scripts that touch the dialog set `CLIPR_SKIP_START_FRESH=0`; the run-2 area A scripts (`app2.cjs`) predate the harness env var, so they were run with `CLIPR_SKIP_START_FRESH=1` exported (`runA.sh`).

## New findings

| ID | Severity | One line | Proof |
|---|---|---|---|
| V18-F-1 | major | After Start fresh the app reloads and the same dialog is shown again, because main's `startFreshPending` is never cleared once answered. Pressing Start fresh again makes a second backup ("2026-11-25 2") and reloads into the dialog again, forever. Keep also re-shows after any window reload in the same session. A relaunch is fine (answer is stored). | sf2-loop.txt (round 1/2/3: dialog true, backups grow, answer "fresh"), sf1-startfresh.txt 3b/4, sf2-after-start-fresh-dialog-again.png. Cause: `settingsStore.ts:216-220` sets the flag at load, `startFresh.ts` never resets it, `getSettings().startFreshPending()` is read by `startFreshPending` IPC. |
| V18-F-2 | major (likely; proven with stub names) | The top-bar "n of N today" counts distinct `clipId`s, and a Clip-button clip's `clipId` is the suggested name (the video title). Two or three Clip-button clips from one video all carry the same clipId, so they count once: quota 2, three clips with different ranges still read "1 of 2 today" and never "Done for today". Bank clips (b1, b2) count correctly. This is why A2-3 is only partly fixed. | a23-quota.txt (usedRanges clipId "Stub Video" twice, header "1 of 2" after 4 downloads), a23b-done.txt (bank clips: "2 of 2" turns into "Done for today"). `campaigns.ts:407-415` `clipsMadeToday` (Set of clipId). |
| V18-F-3 | minor | The clip length row accepts 25:00:00 or 100:00:00 (stored as 90000 / 360000 s) but the loader only keeps 1..86400, so after relaunch the rule is silently gone (field empty) while the file still holds the number. UI has no upper bound message. | cl2-huge.txt. `campaigns.ts` `isRuleSec`, `SettingsCampaign.tsx` `commitLength`. |
| V18-F-4 | polish | Length range cannot be moved past the other end in one step: with 0:30 to 1:00 set, typing min 2:00 is refused ("The first time must not be longer than the second.") and the field snaps back; you must raise the max first. The sentence does not say which end. | cl1-length.txt lines for min "2:00" / max "0:10". |
| V18-F-5 | polish | A legacy/seeded timeline kind "custom" shows "Vertical 9:16" selected and "1080 x 1920" on the Final Cut page, but the written .fcpxml is the custom size (1280x720 at 24). Custom can no longer be set from the new page (the old `EditorHandoff.tsx` select still has "Custom size"; whether that component is rendered anywhere was not verified). | fc1-timeline.txt custom-seeded, fc1-custom-seeded.fcpxml. `FinalCutTimeline.tsx:38`. |
| V18-F-6 | polish | A private video (engine code `private_video`, "private or members-only") is shown on the row as "Only members of this channel can download it." Private and members-only share one code and one sentence. | vc5-failure-copy.txt (private, members). |
| V18-F-7 | polish | The Help "Sent" page has two buttons both named "Back to Help" (the header back arrow and the body button). | hp1-report.txt buttons list. |

Not a defect (checked, because it looked like one): in the harness the backup goes to `$HOME/Clipr backups` unless an XDG documents dir exists, because Electron's `documents` path on this Linux image falls back to `$HOME`. With `user-dirs.dirs` set it is `Documents/Clipr backups/<date>`.

## 1. Start fresh (#132 engine, #137 dialog)

| Check | Result |
|---|---|
| Fresh install (no settings.json) | no dialog; answer stored as "new-install"; data added later and relaunch: still no dialog. Pass (sf1 1, 1b) |
| Existing data, no answer | dialog shown with the right text; Esc does nothing, as designed. Pass (sf1 2) |
| Keep my data | nothing changed (campaigns, bank kept), no backup folder, answer "keep", relaunch: no dialog. Pass (sf1 3) |
| Start fresh | backup `Documents/Clipr backups/2026-11-25/settings.json` holds the campaigns and bank; campaigns/bank/workspaces cleared; answer "fresh"; clip files untouched; relaunch: no dialog. Pass for the data side (sf1 4) |
| Backup fails (made "Clipr backups" a file; chmod does not stop root) | nothing cleared (campaigns 1, bank kept), no answer recorded, dialog stays with "Clipr couldn't make the backup, so nothing was changed.", Keep still works. Pass (sf1 5, sf-fail-01-backup-failed.png) |
| Same-session reload after answering | **fails, V18-F-1** |

## 2. Clip length range per campaign (#145)

- Set 0:30 to 1:00: stored 30/60. Empty clears an end. "30" reads as 30 s. Enter and Tab (blur) both commit.
- Rejected with "Use minutes and seconds, like 0:30.": 0, abc, -5, 0:30.5. Min above max: "The first time must not be longer than the second." Field reverts. Huge: **V18-F-3**. Ordering friction: V18-F-4.
- Export bar (clip length label): 0:45 "fits Acme's 0:30 to 1:00" (Ice length); 1:30 "30 s over Acme's 1:00"; 0:15 "15 s under Acme's 0:30"; exactly 0:30 and 1:00 fit. Out-of-range is plain text (fg, not red). Clip button stays enabled and a 90 s clip is made (Acme/Podcast Long.mp4, History 1). Matches the "never a block" promise.
- Isolation: Nova has no rule (bar reads "clip length"); Nova max 0:20 does not touch Acme. Relaunch: both rules and the active campaign persist.
- Proof: cl1-length.txt, cl2-huge.txt, cl1-*.png.

## 3. Final Cut page and timeline format (#137, #138, #140)

Settings, Campaigns, Acme, Final Cut Pro opens the page. The Timeline switch reads Vertical 9:16 / Same as video / From your look ("From your look" is disabled with no look). Source clip was 640x360 at 25 fps; the look "Acme grade" is 1920x1080 at 29.97.

| Kind chosen | UI line | Written .fcpxml |
|---|---|---|
| vertical (default) | "1080 x 1920. Frame rate follows the video." | asset 640x360@25; sequence 1080x1920@25. Matches. |
| source | "The video's own size and frame rate." | sequence format = the asset's 640x360@25. Matches. |
| look (uploaded look switches the Timeline to it by itself) | "1920 x 1080 . 29.97p, from Acme grade." | sequence 1920x1080@1001/30000s, plus the look's scale 135%, 3 effects, 2 video filters. Matches. Engine work for "look" is merged (cb290e5), so no gap. |
| look, then Vertical clicked | "1080 x 1920. ..." | sequence 1080x1920@25, look effects still applied (the page says the look's zoom fills it). Matches. |
| look chosen, then "No look" | Vertical shown, "From your look" disabled | stored kind stays "look" but the file is vertical, as the UI says. Matches. |
| custom (seeded) | shows Vertical 9:16 | 1280x720@24. **Mismatch, V18-F-5** |

Nova's handoff settings were not touched by changes on Acme. Proof: fc1-timeline.txt, fc1-*.fcpxml, fc-*.png. Final Cut opening itself is macOS-only and was not exercised (the file is written and the toast path ran).

## 4. Help "report sent" and failure sentences

- Help Report a problem against a local relay (patched copy of `out/`, RELAY_URL to 127.0.0.1; the relay itself is untested here): relay answers 202 gives "Sent. Thank you." + "It went with the error, the version numbers and a cleaned log. There's nothing else to do." + Back to Help + Copy details (copies the diagnostics, label turns "Copied"). Send is disabled for an empty note. Relay 503 or unreachable: "Saved. Clipr will send it when it can." with the kept explanation, Copy details, report queued in `pending-reports.json`; Back to Help returns to Help and the report form comes back empty and not "Sent". Pass. Proof hp1-report.txt, hp-sent-01-after-send.png. V18-F-7.
- Failure rows (vc5-failure-copy.txt): offline: "No connection. It picks up where it stopped when the connection is back." (no button); with the connection back and an online event the clip is made by itself (vc5c). While still failing, after the third try: "No internet connection." + Retry (vc5b). 403: "YouTube refused the media request for this video. Try again in a moment." + Retry + Copy details (copied text starts "Clipper diagnostics, Failure id, Error code: access_refused"). Bot check / sign in: "YouTube wants you signed in for this video. Sign in, then Retry. Your range is kept." + Sign in + Retry. Removed: "This video was removed or isn't available. Your range is kept." + Show video in browser + Save for later. Age: sign-in sentence. Disk full: sentence plus Change folder. Unknown error: "YouTube stopped the download." + Retry + Copy details. The old fallback "Clipr is updating its download tools" no longer appears. Gap: removed, sign-in and members rows have no Copy details (the sentence is final); V18-F-6.

## 5. Area A minors on v18

| ID | Verdict | Proof |
|---|---|---|
| A2-2 first clip during the sweep | fixed: clip waits for the sweep, goes out `auth mode=browser requested=1080`, no sign-in toast (stub delivers 360, unrelated) | a22-a28.txt, A-r2-a11.txt part 3 |
| A2-3 top bar "Done for today" / "3 of 2" | partly: "3 of 2" is gone and bank clips reach "Done for today", but same-named Clip-button clips never count past 1 (V18-F-2) | a23b-done.txt, a23-quota.txt, A-r2-a6.txt |
| A2-4 "A/B" vs "A:B" | fixed: "A:B" refused with "Another campaign already saves to a folder with that name. Change a character or two." | A-r2-a3.txt |
| A2-5 double-click Delete | fixed: double click (30 ms) deletes nothing; armed state reads "Click again to delete", disarms after about 5 s, on Back and on closing the drawer. A later deliberate second click was not re-run | A-r2-a5.txt |
| A2-6 "Clipr data" folder | fixed: clean HOME, first launch creates only Downloads/Clipr (settings still name a "Clipr data" path that is not created) | a26-datadir.txt |
| A2-7 form focus | fixed on the first-run form: typing without a click fills Name, focus is on #ui-campaign-name. The "new campaign" from the menu path was not re-run | A-r2-a11.txt part 1 |
| A2-8 Saved toast | fixed: toast sits above the footer, auto-dismisses at 10 s, pill reachable (element at the pill's centre is the pill) | a22-a28.txt, a28-toast-not-over-pill.png |

## User stories run

1. Updater: I update with campaigns and bank, see the one-time prompt, choose Keep, relaunch: not asked again, data intact. Pass.
2. Updater: I choose Start fresh: backup written to Documents/Clipr backups/<date>, Clipr opens like new, clip files stay. Data side pass; the dialog coming back is V18-F-1.
3. Updater whose Documents is not writable: Start fresh says it could not back up, changes nothing, I can still Keep. Pass.
4. New user: first launch of a fresh install never sees the prompt, even after I add campaigns. Pass.
5. Editor with an agency range: I set 0:30 to 1:00 on one campaign; Export bar says fits/over/under in plain words and still lets me Clip; the other campaign is unaffected; survives relaunch. Pass.
6. Editor fat-fingers the range (0, abc, min above max, 100:00:00): refused with a sentence, except 25h+ which is accepted and silently lost on relaunch. V18-F-3/4.
7. Editor sets Final Cut timeline to Same as video: written project uses the source size and 25 fps. Pass.
8. Editor uploads a look: Timeline flips to From your look, line says "1920 x 1080 . 29.97p, from Acme grade", file matches. Pass.
9. Editor removes the look while on From your look: page falls back to Vertical and the file is vertical. Pass.
10. Editor has a legacy custom timeline: page says Vertical, file is custom. V18-F-5.
11. Editor reports a problem from Help: Sent page, Back to Help, Copy details; with the relay down it says Saved and queues it. Pass.
12. Editor's clip fails offline, then the line returns: row says it will pick up, and it does; if the line stays down it ends at "No internet connection." with Retry. Pass.
13. Editor hits 403, a sign-in wall, a removed video and a full disk: each row says what happened and what to press; 403/unknown add Copy details. Pass (V18-F-6 wording).
14. Editor with a quota of 2 makes 2 bank clips: "Done for today". With 3 Clip-button clips from one video: "1 of 2 today". V18-F-2.
15. Editor makes the first clip seconds after launch while sign-in is being checked: it waits and goes out signed in. Pass.
16. Editor double-clicks Delete campaign: nothing is deleted. Pass.
