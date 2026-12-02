## Crash note, offline, free-space check — wording and placement (Liam, 25 Nov, card "Keep as drawn")
Canvas boards 03.6.3 Clipr crashed and 03.6.2 Broken on purpose, section "Before a clip starts, and offline" (v116).
- Crash: status block at the top of Export: "Clipr closed unexpectedly. Your work is back." + Send report (Ice outline) + Copy details. Only says "Your work is back" when it is true.
- No connection: the clip's own row: "No connection." then "It picks up where it stopped when the connection is back." No pill, no red; progress bar stops. Top bar, after "2 of 3 today": dim "· Offline. Clips carry on when it's back." Gone when back online.
- Free space: when Clip is pressed, check free space vs estimated size; warn only when clearly short. On the clip's row: red "There isn't enough space for this clip." then "It needs about 180 MB and 60 MB is free. It waits here until it has somewhere to go." + Change folder pill. Not a dimmed-Clip reason.
- Mac update pill "Get version <x>" (opens installer download; Windows keeps "Restart to update"), Help "No answer for that yet" (04.5.8) and Help "Sent" (04.5.7) drawn as decided.
Still open: when the crash note goes away; whether typed Help search words carry into Report a problem.

## Clip length range per campaign (Liam, 25 Nov 08:47 UTC, card B) — closes "Band room line"
Sheet: design/options/clip-length-range.png (fc/gen46.py, option B).
- Campaign settings get one optional row "Clip length [0:30] to [1:00]", empty by default, with the hint "Leave empty if <Campaign> has no length rule."
- Empty: the export bar shows plain "0:42 clip length" (unchanged).
- Set and the clip fits: the length stays Ice, and the label reads "fits Acme's 0:30 to 1:00" (fg-dim).
- Over or under: the length and label are plain fg text, for example "14 s over Acme's 1:00" or "8 s under Acme's 0:30". Not red, and Clip still works.
- Dropped: the hard cap, the separate target length, the room meter, red, toasts. The old "in band for Acme, 11 s of room left" line is superseded.
- For a joined clip, the check uses the joined total.

## Folder not writable (Liam, 25 Nov 08:49 UTC, card C): say which cause it is
Sheet: design/options/folder-not-writable.png (fc/gen47.py). The approved failure row on the clip's own Export row (reason in red, plain part in fg-dim).
- Drive not connected: "The drive with Acme's folder isn't connected." then "Plug it back in and it carries on by itself, or pick another folder." [Change folder]. It resumes by itself when the drive comes back.
- Folder refuses writes: "Clipr isn't allowed to save in Acme's folder." then "Pick another folder, or give Clipr access to this one." [Change folder] [Show folder (plain)]. Show folder opens it in Finder or File Explorer.
- Checked when Clip is pressed, before anything downloads, and again on save. The range is kept, other clips carry on, and Copy details joins only if the problem stays.

## Age-restricted and members-only (Liam, 25 Nov 08:54 UTC, card A): Sign in on the clip's row
Sheet: design/options/age-restricted.png (fc/gen48.py, option A). Only shows after the silent browser sign-in found none or YouTube still refused.
- Age-restricted row: "YouTube only shows this video to signed-in adults." then "Sign in once and it tries again by itself. Your range is kept." [Sign in (Ice)] [Save for later (plain)]. Sign in opens the approved Help sign-in page (the same one as "Sign in for 1080p"). When a sign-in lands, the clip retries by itself, and the export bar's "at 360p" goes too.
- Members-only row: "Only members of this channel can download it." then "Your range is kept." [Show video in browser] [Save for later]. If there is no sign-in yet, it offers Sign in first.
- Dropped: a browser picker on the row (B), the export-bar warning at open (C), an in-app Google login, and the word "cookies" on the row. Not verified against real YouTube.

## Update downloading (Liam, 25 Nov 10:31 UTC, card A): quiet pill with the percent, as built in PR #152
Sheet: design/options/update-downloading.png (fc/gen50.py, option A). While a new version downloads, the top bar shows a non-clickable status pill in the Restart pill's place (left of Panels, Help and Settings): 32px tall, 16px radius, hairline-strong outline, fg-dim 13px "Downloading update 42%". It becomes "Restart to update" (Windows) or "Get version <x>" (Mac) when done. No glow, no dialog, no cancel.

## Out point past the end (Liam, 25 Nov 10:32 UTC, card B): stop at the end, one dim line
Sheet: design/options/out-past-end.png (fc/gen49.py, option B). Only imported or typed times can pass the end, because dragging can't.
- Clipr moves the out point to the video's end (e.g. 2:14:33) and the length updates.
- Under the row's times, one fg-dim line: "Ran past the end; stops at 2:14:33". Clip works straight away. The line goes once the clip is opened or changed.
- If the in point is also past the end, nothing can be clipped, so that row gets the approved failure row ("This part isn't in the video.").
- Dropped: silent clamp (A), the red note with Clip dimmed (C), a dialog, a toast, refusing the import.

## Restart pressed while a clip is being made (Liam, 25 Nov 10:36 UTC, card A): waits, then restarts
Sheet: design/options/update-restart-while-making.png (fc/gen51.py, option A). Pressing "Restart to update" while a clip is being made turns the pill into a quiet "Restarts after Cold Open": hairline-strong outline and fg-dim text. With several clips being made it names the last one, or reads "Restarts after these clips". When those clips are made, Clipr restarts by itself and reopens the same video. Pressing the pill again cancels it, and it goes back to "Restart to update". Clips that are only waiting don't hold the restart up. Dropped: the greyed pill (B), the popover with Restart now (C), a dialog and a countdown.

## Unsaved range on the timeline (Liam, 25 Nov 12:27 UTC, card A): Create clip on the range, with an ×
Sheet: design/options/unsaved-range.png (fc/gen53.py, option A). Liam's ask: after dragging with Select range, nothing invited making the clip (only ⌘B in a hint) and there was no way to remove the range.
- While a range isn't a clip yet, its bar on the Clips lane (same place and size as a clip's name bar) has an Ice border on a faint Ice tint. It holds a centred Ice pill "Create clip · <length>", which does the same as Clip / ⌘ Enter, and an × in its top-right corner ("Remove this range (Esc)"). Esc also clears the range.
- Switching tools keeps the range: no auto-clear and no warning.
- Once the clip is made, the bar becomes the clip's name bar, as today.
- Dropped: an "Are you sure?" dialog, the one-time tip on tool switch (C), the Clip glow (B), and a Save button on the range (⌘B still saves for later).

## List rows: ⋯ opens the row in place, with actions as a list (Liam, 25 Nov 12:34 UTC, in words; option C)
Sheet: design/options/row-actions.png (fc/gen54.py, C); confirmation sheet design/options/row-actions-list.png (fc/gen55.py).
- One shared row component for Videos, Export and History. Every row has an always-visible ⋯ (32px, fg-dim) at the right. Nothing appears or moves on hover.
- Clicking ⋯ makes the row taller. A hairline divider goes under the row's main content (thumbnail, text), and below it the row's actions are a list, one per line: 44px each, icon in fg-dim, word in fg. Remove is red text with a red icon, never a red fill.
- Actions by list:
  - Videos: Mark done, Open on YouTube, Remove video.
  - Export (waiting clip): Clip now, Rename, Remove.
  - History: Show in Finder / File Explorer, In editor, Go to source. These replace the hover-label icon buttons.
- One row open at a time. Esc or clicking ⋯ again closes it. Remove asks nothing; the approved 8 s Undo ring follows.
- Clicking the open (Ice-outlined) video again closes it. The middle returns to the empty workspace, and that video's marks and waiting clips are kept.

## Preview: Clipr plays the video itself (Liam, 25 Nov 12:44 UTC, card A)
Liam disliked the YouTube embed's on-video UI (title strip, "More videos", link icon, logo), which stayed visible while playing. YouTube's embed terms don't allow hiding or covering it. Decision: the preview stops using the YouTube embed. Clipr streams a low-quality copy through the yt-dlp it already ships, into its own <video> element. No YouTube UI at all, and scrubbing is frame-exact. Clipr's own transport controls (approved) stay as they are. The audio lanes and dub preview follow from the stream. Do NOT crop, scale or cover the iframe. Engine provides the stream URL or a local proxy; the Renderer swaps the player. Not verified against real YouTube from cloud sessions.

## Preview: keep the YouTube embed (Liam, 25 Nov 12:47 UTC, in words), which SUPERSEDES "Preview: Clipr plays the video itself"
Liam doesn't want extra storage on users' machines, and streaming outside the embed can't be made reliable without a cached copy. So the own-player plan is cancelled. The preview stays the YouTube embed with its normal behaviour: its UI fades while playing and comes back on pause. Remove whatever was added to try to hide the embed's UI (it made the UI stay on screen while playing). Don't crop, scale or cover the iframe. docs/briefs/preview-stream.md is cancelled.

## Adding a video mid-session (Liam, 25 Nov 12:54 UTC, card A): the top bar's centre is the link field
Sheet: design/options/add-video.png (fc/gen56.py, option A). Supersedes "plain title in the top bar" and "search also takes a pasted link" (24 Nov).
- The centre of the top bar is a rounded 36px field (raised bg, hairline-strong border, 460px wide) with a search icon. At rest it shows the open video's title in fg. Nothing else is added to the bar.
- Click it: it takes focus (Ice border) and selects the title. No new key: ⌘V / Ctrl V anywhere already opens a pasted video link (05.1), and ⌘L stays Loop the range. Paste a link and press Enter: the new video opens, joins the Videos list and becomes the open one. Under the field a small panel says "Add this video · Enter" and "Opens it for <Campaign>. Nothing is downloaded yet." Esc puts the title back.
- The Videos tab's search is search-only again: it finds videos you've already added. No field does two jobs. Its placeholder becomes "Search your videos".
- On the cold start, the big "Paste a link" field is unchanged.
- Open for later: typed words that aren't a link just show "Paste a YouTube link" (no web search).

## Sections on the timeline: add, resize, move, merge (Liam, 25 Nov, asked me to answer the card for him after his description; option A)
Sheets: design/options/section-editing.png (fc/gen57.py, A) and design/options/move-range.png (fc/gen58.py). Move-range confirmation card was still open when this was logged.
- Add: a thin Frost line with a "+" at the clip's far left and far right ends adds a section on that side. Adding between sections is still + section in the export bar.
- Resize: the Ice grip handle on each section edge (Pointer tool).
- Move (Liam's description): with the Pointer, press and hold a selected range's body and drag. Its length stays the same and its times change (a small pill shows them live). Nothing in between is cut out.
- Merge: when a dragged range's edge meets another range, the two touching handles disappear and the two outline as one in Frost, with the label "Joins when you let go". It only joins when the mouse is released; dragging back out brings the handles back and it splits. After release only the outer ends have handles, one range, no "skipped".
- Edge scroll: dragging toward the left or right edge of the timeline scrolls it (faster nearer the edge, like the playhead) and stops at the start and end of the video. Esc during a drag puts the range back.
- Sections that overlap because the times were typed or imported keep the approved "These overlap" chips with Merge / Keep both (03.2.21).

