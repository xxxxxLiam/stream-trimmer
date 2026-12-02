# Brief: Renderer, Start, Settings and Help — audit run 2 closing pass on v18.0.0 (new features)

Owner: "Renderer: Start, Settings and Help" (built #137, #138, #145). Report and proof: `docs/audit/run-2/v18/v18-features.md`, scripts `run-2/v18/scripts/v18-features/`, proof `run-2/v18/proof/v18-features/`. PR into `rebuild/canvas` with `[skip release]`; R1 merges once full `npm run check` passes on the merged tree.

## Majors (being re-checked independently; addendum follows if confirmed — read them now)
- **V18-F-1** Start fresh's own reload shows the dialog again (`startFreshPending` not cleared in-session, `settingsStore.ts:216-220`, engine side from #132); pressing Start fresh again makes a second backup ("2026-11-25 2") and loops. Relaunch is fine. Coordinate with Engine: Updates and sign-in if the fix is in main.
- **V18-F-2** top bar "N of M today" counts distinct `clipId`; Clip-button clips carry the video title as clipId, so three different clips read "1 of 2 today" and never "Done for today" (`campaigns.ts:407-415`). Bank clips count right. (A2-3's remaining half.)

## Minor / polish
1. **V18-F-3 (minor)** clip length rule accepts 25 h+ (stored 90000 / 360000 s) but the loader keeps only 1..86400, so the rule silently vanishes on relaunch. Refuse above the loader's cap with a sentence (or align the cap).
2. **V18-F-4 (polish)** the length range can't be moved past the other end in one step (min 2:00 with max 1:00 snaps back) and the message doesn't say which end.
3. **V18-F-5 (polish)** a legacy timeline kind "custom" shows "Vertical 9:16" on the Final Cut page while the file is 1280x720@24 (`FinalCutTimeline.tsx:38`). Show what the file will be.
4. **V18-F-7 (polish)** the Help "Sent" page has two buttons both named "Back to Help".
(V18-F-6, private shown as members-only, is in the Export and History v18 brief as V18-M-1.)

Definition of done: a test per item with a negative control noted in the PR; re-run the matching v18-features scripts; full check green; reply to "Planning: Full functional audit" with the PR link.

## Addendum: re-check results (`v18/verify-F.md`)
- **V18-F-1 CONFIRMED, major — do first.** `settingsStore.ts:216-220` sets `startFreshPending` at load and nothing clears it once an answer is stored (getter `:314`, `answerStartFresh` in `startFresh.ts`); `useStartFreshController.ts` reloads, the reload asks `startFresh:pending` again and gets true. Keep also re-shows it after any reload. Fix: clear the flag when an answer is stored. Test: answer, reload, no dialog, one backup; negative control.
- **V18-F-2 PARTLY, now minor.** In a clean folder the count is right. It breaks when the clips folder already holds a file with the name the clip would get (e.g. the same video clipped on an earlier day): the file is saved as "Podcast Long 2.mp4" but `taken` (`App.tsx:403`, from `downloads.map(label)`) lacks "Podcast Long", so the next clip reuses clipId "Podcast Long" and `campaigns.ts:411-415` counts it once; "Done for today" never comes. Fix: build `taken` from requested names (clipIds plus labels), or count cuts rather than distinct clipIds. Repro: `v18/scripts/verify-v18-F/f2.cjs` with a pre-seeded "Podcast Long.mp4".
