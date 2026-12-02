### C-7  A stalled or slow clip cannot be cancelled
- **Severity**: minor
- **Status**: confirmed
- **Steps**:
  1. Stub `holdMs: 40000`. Make a clip; the row sits at "Making · 79%".
  2. Look for a way out: row buttons, Esc, marking the video Done.
- **Expected**: a way to stop a clip that is not finishing (brief: "cancel mid-download"); Clip should not stay dead for that video.
- **Actual**: the Making row has no control; Esc does nothing; Clip stays dimmed ("A clip is being made"). Cancel exists only in the workspace tab strip, which no longer exists in the one-video model. Marking the video Done does not cancel; the yt-dlp process keeps running. Workaround: switch video or quit and relaunch (state is safe, see story 10).
- **Proof**: `proof/C/C7-nocancel.txt`; `scripts/C/s12.cjs`.
- **Suspected file**: `src/renderer/src/features/clips/components/MakingRow.tsx:43-80`, `src/renderer/src/routes/App.tsx:178-195` (`cancel` reported to a tab strip that is gone).

### C-8  Offline or any non-tool failure says "YouTube stopped the download... will try once more" and never escalates
- **Severity**: minor
- **Status**: confirmed
- **Steps**:
  1. Stub `failDownload` with `ERROR: [download] Got error: <urlopen error ... name resolution>` (or HTTP 403).
  2. Make a clip; wait; press Retry twice.
- **Expected**: a cause that fits (no connection), a retry that is real, and after a failed retry the second-failure row (Retry plus Copy details).
- **Actual**: identical sentence each time, promising a retry that never happens. Because the engine's row state always carries `attempts: 1` unless its own tool-update retry ran, the client's own count is ignored and Copy details never appears. Private-video and out-of-space rows behave as designed.
- **Proof**: `proof/C/C8-network-copy.txt`; `scripts/C/s7b.cjs`, `s7c.cjs`.
- **Suspected file**: `src/renderer/src/features/clips/utils/clipFailure.ts:20-27,41-47`.

### C-9  End card buttons "Open the bank" and "Open a video" do nothing; no "Done for today" action
- **Severity**: minor
- **Status**: confirmed
- **Steps**:
  1. Seed quota 2 of 2 made today and an empty bank (or quota 0 of 2 and an empty bank); let the video reach its end.
  2. Click the single button on the card.
- **Expected**: decisions-current.md "end card with Next video and Done for today"; a button should do what it says.
- **Actual**: the card shows "Done for today / That is all for Acme today / 2 of 2 made, nothing waiting" with **Open the bank**, or "Nothing left in the bank" with **Open a video**; both are wired to `() => {}` (App.tsx comment says "Not wired yet"), so the click changes nothing. Next video and Shift+N work.
- **Proof**: `proof/C/C9-endcard-deadbtn.txt`, `proof/C/C9-endcard.png`; `scripts/C/s16.cjs`.
- **Suspected file**: `src/renderer/src/routes/App.tsx:443-455` (`onOpenBank`, `onOpenVideo`).

### C-10  The destination menu cannot be opened while Clip is dimmed, and the arrow gives no reason
- **Severity**: minor
- **Status**: confirmed
- **Steps**:
  1. Open a video with no range marked, click the arrow beside Clip (or Tab to it).
  2. Repeat while a clip is being made.
- **Expected**: decisions-current.md "The arrow menu sets where clips go... Clip stays focusable while dimmed". Only Clip itself is described as dimmed.
- **Actual**: both halves share `disabled`: the arrow has `aria-disabled` and no click handler, and no tooltip, so the editor choice (and, for Final Cut, the per-campaign Final Cut fields that only appear once it is ticked) cannot be set until a range is marked. Workaround: mark a range, pick, unmark.
- **Proof**: `scripts/C/s4.cjs` output (`menuAria: "true"`, click times out); `scripts/C/s4b.cjs`.
- **Suspected file**: `src/renderer/src/shared/components/SplitButton.tsx:53-61`.

### C-11  Destination menu keyboard route: focus is not moved in, Esc from the arrow does nothing, and focus is lost on close
- **Severity**: minor
- **Status**: confirmed
- **Steps**: mark a range, focus the arrow, press Enter (menu opens), press Esc, then ArrowDown, Tab, Esc.
- **Expected**: CLAUDE.md "anything scrollable needs a keyboard route"; a menu that opens from the keyboard should take focus and close on Esc.
- **Actual**: focus stays on the arrow; Esc does nothing there (the handler is on the menu, which does not hold focus); ArrowDown does nothing; Tab reaches the first item; Esc then closes it but focus drops to the top of the page (campaign chip). Click selection, tick and persistence work.
- **Proof**: `scripts/C/s4b.cjs` output.
- **Suspected file**: `src/renderer/src/features/player/components/ClipButton.tsx:41-48`.

### C-12  "Make this clip" stays live while another clip is making: wrong name on the Making row, request dropped, Undo window cut short
- **Severity**: minor
- **Status**: confirmed
- **Steps**: press Make on Honest Version, then at once on Big Deal; also press "Remove from this video" on the one being made.
- **Expected**: either the second is queued or the row buttons are dimmed like Clip.
- **Actual**: the Making row switches to "Big Deal · Making 79%" while Honest Version is the one being made; Big Deal is never made and is not told so. When Honest Version finishes the done row correctly says Honest Version. Removing a moment mid-make still makes the file but records no used range (`used []`, quota count misses it). Starting any new clip also ends the previous clip's 8 s Undo immediately, and History has no Undo.
- **Proof**: `proof/C/C12-race.txt`; `scripts/C/s22.cjs`, `s6.cjs`.
- **Suspected file**: `src/renderer/src/features/clips/hooks/useExportMutations.ts:30-50` (no busy guard; `setMakingName` set before the busy check).

### C-13  Import accepts names the naming rule forbids, and the saved file name can differ from the row name
- **Severity**: minor
- **Status**: confirmed
- **Steps**: paste lines named `Same Name` (twice), `A Really Long Name With Many Words In It`, `😀 Emoji Clip`, `bad/na:me*?`; Bank them; Make each.
- **Expected**: two words at most, safe file names, repeats numbered (decisions-current.md); the repo's own `checkNames` rejects these.
- **Actual**: all five are banked unchanged (the drawer does not call `checkNames`). Make then derives a name: `Emoji Clip`, `Bad Na`, `Really Long` (sensible), `Same Name` and `Same Name 2.mp4` (the second row still says "Same Name", so row name differs from the file), and a 300-letter label becomes a 123-character file name. Import twice is safe (same ranges update, not duplicate) but the second drawer still says "Bank 2 moments" for rows already banked.
- **Proof**: `scripts/C/s13.cjs`, `s18.cjs` output (files listed there).
- **Suspected file**: `src/renderer/src/features/import/hooks/useImportController.ts:46-60`, `src/renderer/src/features/clips/utils/clipName.ts:67` (`checkNames` unused here).

### C-14  After a Clip from a range that equals a waiting moment, the moment stays Waiting and two labels overlap on the Clips lane
- **Severity**: minor
- **Status**: confirmed
- **Steps**: open the Workspace fixture (Honest Version selected, range marked), press Clip.
- **Expected**: the moment is marked made, one label.
- **Actual**: the file is made and counted, but "Honest Version" stays in Waiting, and the lane draws `ACM-podcast214-01` over `Honest Version` as overlapping text.
- **Proof**: `proof/C/C14-overlap.png` (original `/tmp/claude-0/audit/out-C/s1/02-done.png`) (copy at `proof/C/C14-overlap.png`); `scripts/C/s1.cjs`.
- **Suspected file**: `src/renderer/src/routes/App.tsx:374` (`recordUse` only; no `bank.markCut`), `ClipsLane.tsx:54-70`.

### C-15  A Windows-reserved bank name such as `CON` is saved as `CON.mp4`
- **Severity**: polish
- **Status**: likely (cannot run Windows here)
- **Steps**: bank a moment named `CON`, Make it. The engine's own `safeFileName` handles reserved names; the save path in `sanitizeFilename` did not.
- **Expected**: a name Windows can create.
- **Actual**: `Acme/CON.mp4` written on Linux; on Windows the name is a device name.
- **Proof**: `scripts/C/s18.cjs` output.
- **Suspected file**: `src/renderer/src/modules/clipper/hooks/useClipDownloadMutations.ts:193-194`.

## Unverified (needs real network / Mac / Windows)
- Real YouTube downloads, the 1080p-or-best rule against real formats and the 360p degrade path (the stub offers a 1080p format and returns a 1080p file, so "Downloaded at 1080p" is only a stub-fed check), signed-in behaviour.
- Dubbed audio: "ES" files are produced, but the stub gives the same audio for every language.
- Premiere Pro, Final Cut Pro, DaVinci Resolve and CapCut actually opening. On Linux "In editor" shows no message at all when clicking (helper D owns the handoff).
- Show in Finder / File Explorer (no observable effect here), Trash on macOS and Windows (Linux Trash worked), Windows reserved names (C-15), the desktop notification when the queue finishes.

## Passed (proved in the running app)
- Clip button: click and Ctrl+Enter make a clip; triple Ctrl+Enter makes one; dimmed with the reason on hover **and** keyboard focus, `aria-disabled`, focusable, Enter and Ctrl+Enter do nothing while dimmed; busy reason while making.
- Destination menu: Save to folder, Premiere Pro, DaVinci Resolve, CapCut (Final Cut is correctly not offered on Linux); tick on current; choice persisted in `clipper.clipDestination` and still ticked after relaunch; fresh state ticks Save to folder only.
- File on disk: MP4, H.264 + AAC, 1920x1080 from the 1080p source, duration equals the marked range (42.00 s, and 35.02 s joined); joined clips are one file, sections in locked order, skipped part left out.
- Export sentence "Makes 2 clips Original + ES to ..." and "Makes 1 clip to ..." with no dubs; Audio menu; folder button edits the same folder as Settings and clips land there.
- Export rows: Preparing then progress then done, 8 s Undo with countdown, Undo moves the file to Trash and restores moment, ranges and quota (single language); Show in folder and In editor icons; Failed row, Retry, and a later success clears it; private-video and out-of-space copy rows.
- History: grouped by day (Today, Yesterday, dated), midnight edges right, comments exports excluded, missing file flagged, pills combine, Clear filters, count text.
- Import drawer: good lines, junk, past-the-end, reversed, zero length flagged with one action each; duplicates by range update instead of duplicating; importing twice safe; 3,000 rows imported in about 3 s.
- Videos list: switch, Done with 8 s undo line, Next video (button and Shift+N), pasting a link adds the video; end card text and counts.
- Interruptions: kill and quit mid-download leave nothing in the clips folder, bank and quota untouched, retry works after relaunch; two videos can clip at once without name or file clashes; same-name clips get " 2".
