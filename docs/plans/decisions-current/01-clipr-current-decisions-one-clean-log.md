# Clipr: current decisions (one clean log)

Reconciled by Planning on 2026-11-24 (second pass 12:50 UTC, for Liam's one-video-at-a-time model) from workspace-decisions.md, the flow-*-decisions.md files, flow-cross-audit-decisions.md and the plans, following finding 5 of [approved-audit.md](approved-audit.md). **Build threads read this file, not the raw logs.** A raw entry that disagrees with this file is superseded. Where two of Liam's choices conflicted, the later one wins, and the source is named. All conflicts are settled; nothing is open.

## Workspace layout
- **One source video open at a time** (Liam, in words, 2026-11-24 14:44 SAST). There are no video tabs and no title dropdown; the top bar shows a plain title. You open another video from the left panel. (WS "One video at a time"; Liam is still to check it drawn.)
- **Left = source videos** (the long videos you clip from). The left **Videos** list is also the switcher: click a video to open it. Videos can be removed or marked done from this list, and how is on a card in Design (OPEN there, not here). The left group also holds **Transcript | Markers** for the open video.
- **Right = Export | History.** Export **is the bank**: the moments waiting to be exported, plus the clip being made. History holds the clips already exported. (WS "One video at a time")
- Preview in the centre, timeline full width and full bleed underneath. Groups have Premiere-style tab strips; panels can be moved, grouped, resized and closed.
- Top bar: window dots, campaign chip with "2 of 3 today" (shown once a campaign exists; its menu has "<Campaign> settings"), plain title, and the icon-only **Panels | Help | Settings**. The Panels menu has a tick per panel, Reset layout and Save layout (your own arrangement; built-in presets are dropped).
- Tab strip overflow: scrolls sideways with no scrollbar, + and menu pinned, a fade on the side with hidden tabs, and a selected tab scrolls into view.
- Superseded: the open-video tabs in the top bar (WS "Open videos", picked and then reversed in words), the title dropdown, "Bank" as a left-side tab (the bank is now Export on the right), the top-bar toggle buttons, Details, the Layout menu, presets, and Clips as the right panel's name.

## Preview
- **No Clip | Video tab.** The preview follows the selection. With no clip selected it plays the whole video from the playhead (video times, e.g. 1:12:31 of 2:14:33). With a clip selected it loops that clip in clip time, and a joined clip plays its sections in order with the skipped parts left out. Header: time on the left, total length on the right. (WS "Tab removed")
- Transport A: loop, speed (1x, 1.5x, 2x), step back 5, play, step forward 5, volume, full-screen. The last button is **full screen**, and Esc exits. (WS "Preview button", "Preview full screen")
- **Key hints on hover**: each transport button's hover label says what it does and its key ("Play or pause  Space", "Forward 5 s · hold L to shuttle  L", loop "⌘L / Ctrl L"). Nothing is printed under the buttons. Keys: J back, K stop, L forward, Cmd/Ctrl L loops the range. (WS "Keys J K L", "Learning J K L")
- Scrubber C: one 5px track, brighter inside the zoomed part, with the Ice range, flags and playhead. (WS)
- Superseded: the Clip | Video tab (both entries), "Play joined" (flow-joined step 2), pop-out floating preview.

## Timeline
- Body C: unused footage dimmed, made clips bright with a Frost edge, and clip names in a **Clips** lane underneath (the lane keeps the name "Clips"). Filmstrip thumbnails (Engine), no waveform. (WS)
- Header: no IN/OUT captions. The length is the largest number (22px, Ice) with a small "clip length" label. (WS "Timeline body", "Header length")
- Bottom bar (one lifted full-width bar): tools **pointer, clip (scissors), flag, hand, zoom** on the left, the export sentence in the middle, and the zoom slider with Fit on the right. (WS "Bottom row", "Flag tool", "Footer")
- Transcript lane: optional, one line of words above Source, shown or hidden from the **Panels menu**, with a plain "Transcript" label and no icon on it. (WS)
- Clip name label on the timeline: exactly as wide as its range, no chevron, ellipsis plus a tooltip. Joined clips use **one connected bar** (the SETTLED entry): solid section buttons, the name in the first, the total in the last, and a dashed "skipped Ns" stretch. (WS)
- **Joined sections far apart (C)**: while a joined clip is selected, the skipped part folds into a short marked strip ("8:34 folded") with a jump in the ruler times. Both sections stay at a normal zoom with grabbable ends, and clicking the fold opens it. Renderer, small to medium. (WS "Joined sections minutes apart")
- I, O and M are keys only. Drag, the scissors tool and I/O all set a range. (WS)
- Superseded: header B with IN/OUT/LENGTH captions, the vertical tool rail and other tool placements, and the earlier joined-label looks.

## Making clips
- **Clip** button: split pill (B). The label always says Clip. The arrow menu sets where clips go and the choice sticks: **Save to folder, Premiere Pro, Final Cut Pro, DaVinci Resolve, CapCut**, ticked on the current one, with no default editor. Cmd/Ctrl+Enter. **The editor is chosen only here**; Settings has no Editor row. (WS "Clip button", "Editor lives only in the Clip arrow menu", ICP)
- Clip can't run: dimmed, and hovering it gives the reason ("Set an end first: click the timeline or press O"). The same reason shows on keyboard focus (Frost focus ring) and is its spoken label. Clip stays focusable while dimmed (aria-disabled). (WS "Dimmed Clip, keyboard route")
- **Export sentence** in the bottom bar: "Makes 2 clips [Original + ES] to [folder]", or "Makes 1 clip to [folder]" with no dubs (the Audio button appears only on videos with dubs). The folder button edits the same Clips folder as Settings. **No format or quality choice anywhere: MP4 at 1080p, or the highest the video has below that** (Liam, card, 2026-11-24). (WS "Footer revised", [export-footer-plan.md](export-footer-plan.md))
- Undo: **8 seconds** everywhere. Look A: a thin Ice ring drains around the Undo icon on the just-made row, with the sub-line "Undo · 5 s left", and the row keeps its size when the ring ends. (WS "Undo length", "Undo 8 s look CONFIRMED")
- Naming: one name = file = video title = editor project title, two words at most, suggested offline ([auto-name-plan.md](auto-name-plan.md)). The quiet suffixes ("2" for repeats, "ES" for languages) don't count toward the two words.
- Joined clips: + section locks a part, chips in play order with the total, a hard join, one file. (flow-joined, WS "Building a joined clip")
- Superseded: "Clip and open in Final Cut" fixed under the timeline (now the sticky menu), "label names the editor", "Clip all markers" / "Cut all markers" / "Clip these N" (no batch clip from raw flags), and the Languages row in the Clip menu.

## Markers
- A review list: time, words said there, and status. Flags that have a range sit in one Ice-bordered group, "Both have a range", with a **Join** tag. **Trim next flag** opens 30 seconds around the next flag. (WS "Markers grouping and wording")
- Superseded: "Review next", ticks, "Join 2", and "Clip these N".

## Export and History (right panel)
- **Export = the bank**: moments waiting to be exported (with the suggested next), and on top the clip being made, with progress on the row edge (Preparing loop, then a filling bar). On finish there's a full Frost line, the name and the 8 s Undo ring. Rows use icon buttons with labels on hover: Undo, Show in Finder / File Explorer, and In editor. (WS)
- History: every clip already exported, grouped by day, with the pill search. (WS)
- Next video (Shift N) opens the next source video with moments waiting. (WS "One video at a time")

## Videos, Transcript and search
- Pill search (Enter makes a pill, pills combine, Clear filters, a quiet count) is used for the **Videos list and History**.
- **Transcript search is find-in-page, not pills**: matches highlight in the text, and up/down jump between them. The empty placeholder reads **"Search, or click a line"**, with no intro line above. (WS "Transcript search", "Transcript intro placement")
- Transcript tab A: timestamped lines that follow the video; drag across lines to set the range, snapping to words. The transcript is a Core tool; flow-core-loop's "helper, Later" is superseded.
- Superseded: "one search component for Bank, History and Transcript", and the intro lines "words are the navigation" and "Click a line to jump there."

## Campaign day
- Per campaign: quota, schedule, "2 of 3 today", then **Done for today** in Frost. At the end of a video there's an end card with Next video (Shift N). (WS "Next video and Done for today")
- **No end-of-day summary popup** (WS, later) supersedes flow-campaign-day's "short end-of-day summary once a day". The per-campaign "3 of 3 made, nothing waiting" line on the end card replaces it.
- The only alert is the desktop notification when the queue finishes.

## Settings (440px drawer)
- Your work: **Campaigns** and **Where clips go = Clips folder** (with Change). This computer: Tell me when the queue finishes and Update automatically. No Editor row (the editor is chosen in the Clip menu), no quality row and no crash switch. (WS "Editor lives only in the Clip arrow menu", Liam's crash card)
- **Campaign form** (A, confirmed drawn): Name, Clips a day, Folder, Languages when the video has dubs, and the **Final Cut library and event** only while Final Cut Pro is ticked in the Clip menu. **No clip id prefix or pattern fields**: clips are named automatically and renamed on the timeline. (WS "Campaign form", "New-campaign form CONFIRMED")
- **Final Cut library and event are per campaign** (A): Library (choose an existing .fcpbundle) and Event (defaults to "Export" under layout A/D; hidden under B/C) live in the campaign's own settings view. The campaign chip menu's "<Campaign> settings" opens it directly. **Layout** row (A, 25 Nov): templates A One Export event (default, keyword collection per source video with each clip's project + raw file), B event per video, C event per day, D one flat event; a list with one line each and a live tree preview under the row. Resolve/Premiere get the same as bins; CapCut has no Layout row. New campaign copies the last layout. (WS "Editor layout A") (WS "Final Cut library and event PER CAMPAIGN")
- Default clips folder: **Downloads/Clipr**, with campaign folders inside (flow-first-run). "~/Clips" on the sheets is a placeholder.
- Superseded: the global Final Cut section in Settings, the Settings Editor row, and the clip id fields.

## Help, tips and reports
- Help: 440px drawer with search and five questions ([help-content-plan.md](help-content-plan.md)).
- Tips: a pointer card with a dotted Ice outline, at most 3 steps, completed by the real action, "Turn off tips" and "Skip step", and never on first launch. This fits flow-first-run's "no tour". ([first-use-tips-plan.md](first-use-tips-plan.md), WS)
- Crash: reopen where you were, a one-line note, Copy details, and **Send report**. Nothing is sent unless pressed. The relay files the issue into the private repo with the error, versions and a cleaned log. Report a problem in Help sends the user's note plus the same details. (action plan)
- **No crash switch in Settings** (Liam, card, 2026-11-24): the "Send a report if Clipr crashes" row is removed. After a crash Clipr always offers Send report, and pressing it is the consent.
- If the relay is down (Liam, card, 2026-11-24): Clipr keeps the report, says so ("Saved. Clipr will send it when it can."), and sends it on a later launch. Copy details still works. No public GitHub page fallback; this supersedes flow-breaks' "prefilled new-issue page".

## Brand
- Logo lockup A (mark + "Clipr" in Inter 500, cut-r with the Ice wedge). Clean Cut palette with Ice #5FD8CA, Frost #B8E4EA and error #FF6363. Flat surfaces, with the brand glow as the one exception. The CLAUDE.md token list and its "no wordmark" rule are updated through the brand brief (action plan); until then CLAUDE.md is out of date on these two points only.

## Handoff
- See [handoff-plan.md](handoff-plan.md) for Mac and Windows and four editors (finding 4).
- An editor that can't take a project (CapCut, or Resolve or Premiere if import fails): open it and show the file in Finder or File Explorer. No drop folder. (Liam, card, 2026-11-24)

## Renderer build (2026-11-24, Liam on cards)
- Build now from the canvas as drawn, workspace board 03.2.1 included, without a review first; refinements after the build (Liam, 20:59 SAST, overriding his earlier "review it first" card).
- No text under 12px: the 11px items on the workspace board become 12px (Foundation wins).
- Built features with no approved board are kept, restyled to the new tokens, and redrawn later.

