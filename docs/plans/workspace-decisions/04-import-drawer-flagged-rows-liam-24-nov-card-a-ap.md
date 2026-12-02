## Import drawer: flagged rows (Liam, 24 Nov, card) — A APPROVED
Sheet: design/options/import-simplified.png (gen14.py). Simplified drawer: one line per moment (name, start · length, rating), no checkboxes, no Cancel (Esc/outside closes), no colour on good rows, heading "6 moments" + meta line, Copy format quiet link, one button "Bank N moments". Problem rows group under "Needs a look" with reason in red and one suggested action pill ("Swap times" / "Skip"). TG-0045, 0052, 0296, 0385, 0392, 0397.

## Import drawer: how it opens (Liam, 24 Nov, card) — A APPROVED
Sheet: design/options/import-open.png (gen15.py). Pasting sheet rows anywhere in the window (⌘V / Ctrl V) opens the import drawer directly. The one visible route is "Import moments ⌘V" in the Export panel's + menu, next to "Add a moment  M". No file picker, no separate import screen, no wizard. TG-0385, 0367, 0296.

## Import drawer: after Bank (Liam, 24 Nov, card) — A APPROVED
Sheet: design/options/import-after-bank.png (gen16.py). Drawer closes; the banked moments sit at the top of Export in a Frost-outlined "Imported N" group with the 8 s Undo ring (same as clips). When the ring empties the glow fades and they join their videos' lists. No "View in bank" button, no toast, no sound. TG-0392, 0391.
Import drawer is now fully decided: layout B (right drawer) + simplified rows + flagged A + opens A + after-bank A.

## History tab row (Liam, 24 Nov, card) — A picked, BUT this re-asked an earlier approval (see "History tab (2026-11-24)": jump-to-source arrow, time, campaign filter). Which one stands is on a card.
Sheet: design/options/workspace-history.png (gen17.py). History rows are the same as a finished Export row: thumb, name, campaign · length, icon buttons Show in Finder / File Explorer and In editor (labels on hover). Grouped by day ("Today 3", "Yesterday 12") under the pill search "Search clips". No rating/topic, no re-export, no delete, no + on the History tab. TG-0391, 0385.

## Markers: clipped flags (Liam, 24 Nov, card) — A APPROVED
Sheet: design/options/workspace-markers-clipped.png (gen18.py). Open flags only in the list (time + words, "Both have a range" Ice group with Join tag, "Trim next flag  N" at the bottom). Once clipped, a flag moves into a folded "Clipped · N" group at the bottom, same pattern as "Done" on Videos. No ticks, dots or per-row buttons. TG-0045, 0391.

## Full screen: correction (24 Nov, 19:25 SAST)
Full screen was ALREADY APPROVED (line "Preview full screen", option A). I re-asked it with new options by mistake and overwrote its sheet; card withdrawn. Sheet restored as a redraw from the logged decision: design/options/workspace-fullscreen.png (gen20.py). The approved decision is unchanged.

## History row: final (Liam, 24 Nov, 19:43 SAST, card) — APPROVED
Earlier pick stands, plus one button: row = thumbnail, name, length, campaign, time; jump-to-source arrow, Show in Finder / File Explorer, and In editor (icon buttons, labels on hover, as on a finished Export row). Grouped by day, newest first; search plus campaign filter on top. Supersedes the "History tab row ... A picked" entry above (which dropped jump-to-source and the filter).

## Sign-in ask placement (Liam, 24 Nov, 20:13 SAST, card) — A APPROVED
Sheet: design/options/signin-where.png (gen21.py). Clipr silently uses the browser's YouTube sign-in. Only when none is found and clips would come out at low quality, the footer sentence gains "at 360p" (error red) and one Ice pill "Sign in for 1080p", before you clip; it disappears once signed in. No popup, no Settings row (Settings has no account row). Not verified against real YouTube (360p figure from the old board).

## "Sign in for 1080p" opens (Liam, 24 Nov, 20:21 SAST, card) — B APPROVED
Sheet: design/options/signin-open.png (gen22.py, option B). The footer pill opens the approved Help sidebar (440px, right) on "Sign in for 1080p": honest line first (Clipr only reads the sign-in to download; never posts, likes or changes anything), then three steps (sign in to YouTube in Chrome/Edge/Firefox/Brave; install "Get cookies.txt LOCALLY" and export youtube.com; drop the file here) and a drop zone "Drop cookies.txt, or choose a file". Fits the flow: Clipr already tried the browsers silently, so the pill only shows when none was usable. Dropped: in-app Google login, Remember tick, success screen (the footer's "at 360p" disappears). Alex 141, 2218; TG-0303, 0385, 0392.

## Wrong cookies file (Liam, 24 Nov, 20:22 SAST, card) — A APPROVED
Sheet: design/options/signin-wrong-file.png (gen23.py, option A). Under the drop zone in the Help sidebar: the reason in error red, then the fix in plain text, one sentence each. Cases: made on google.com not youtube.com; signed out when exported; session ended by YouTube (too old); not a cookies file. Drop zone stays ready; dropping a new file replaces the sentence. No dialog, no toast, no Try again button, Copy details only if the problem stays (flow 7). Success = the footer's "at 360p" and pill disappear, no screen.
Follows from approved picks (not asked separately): when YouTube later ends the session, the footer's "at 360p" + "Sign in for 1080p" pill simply return; rate limiting is not a sign-in problem and keeps flow 7 step 1's handling.

## Setup checklist retired (Liam, 24 Nov, 20:23 SAST, card)
Board 03.5.2 SetupChecklist moves to the Archive page, DEPRECATED: nothing needs setting up before the first clip (flow 2) and every item has an approved home (Settings, campaign settings, Final Cut per campaign, Clips folder, sign-in via footer pill + Help).

## Empty panels (Liam, 24 Nov, 20:25 SAST, card) — A APPROVED
Sheet: design/options/states-empty-panels.png (gen24.py, option A). A panel with nothing in it shows one dim, centred sentence that says how it fills, with its key: Markers "No flags yet. Press M while watching to drop one."; Export "Nothing waiting. Mark a part and press ⌘B to save it for later, or paste moments from your sheet."; History uses the same pattern. No illustration, no heading, no button, no Learn more. Gone the moment something arrives. TG-0045, 0385, 0381, 0397; Alex 2218.

## Opening a video (Liam, 24 Nov, 20:27 SAST, card) — A APPROVED
Sheet: design/options/states-opening-video.png (gen25.py, option A). After pasting a link: the new video's row appears at once at the top of Videos with "Opening…" and the Preparing slide line (short Ice line sliding on the row's edge); the preview shows the title (as soon as known) and "Opening the video… the transcript follows." with the same line on its bottom edge; timeline lanes empty, times shown as dashes; everything else stays usable. No percentage, no overlay, no skeletons, no Cancel (pick another video to stop). TG-0381, 0391, 0303; Alex 845.

## Failed clip download (Liam, 24 Nov, 20:28 SAST, card) — A APPROVED
Sheet: design/options/states-clip-failed.png (gen26.py, option A). The failure is said on the clip's own row in Export (where its progress was): reason in error red ("YouTube stopped the download."), then what Clipr is doing in plain text ("Clipr is updating its download tools and will try once more."), one Ice Retry pill; range kept. If the retry also fails, Copy details joins Retry. Same place for disk-full and can't-download-at-all, each with its flow 7 sentence. No banner, card, dialog, toast or sound. TG-0392, 0381, 0052; Alex 141.

## App update ready (Liam, 24 Nov, 20:31 SAST, card A) — SUPERSEDED 20:32 by B (see next entry)
Sheet: design/options/states-update-ready.png (gen27.py, option A). When a new Clipr version has downloaded (Update automatically on): a small Frost dot on the Settings gear; in Settings, under "Update automatically": "Version 1.4 is ready. It installs when you quit, or now:" + Ice outlined Restart. Installs on quit by itself; never restarts while a clip is being made. No pill, dialog, release notes, progress bar, Remind me later or badge count. Download-tool updates (flow 7) show nothing. TG-0397, 0385, 0381; Alex 2218.

## App update ready, final (Liam, 24 Nov, 20:32 SAST, comment pinned on option B of states-update-ready.png: "Yeah, choose this option") — B APPROVED
When a new Clipr version has downloaded: a "Restart to update" pill (Ice outline) in the top bar, left of the Panels / Help / Settings icons, until you restart. It still installs on quit by itself and never restarts while a clip is being made. No dialog. Replaces the gear dot + Settings line (option A).

## Editor question dropped (Liam, 24 Nov 2026, 20:32 SAST, card "No, Clip menu only")
Clipr never asks for the editor at the first drag-out or anywhere else: the editor is only ever picked in the Clip arrow menu (sticky destination, no default). Supersedes "Editor question timing" (flow 2) and any first-drag editor ask in flow 6.

## First clip teaching (Liam, 24 Nov, 20:35 SAST, card) — A APPROVED
Sheet: design/options/first-clip-teach.png (gen28.py, option A). On the first video, with nothing picked, the empty Source lane shows one dim hint: "Drag on the timeline, or press I and O, to pick the part you want. Then Clip." (merges flow 2's "Press I to start, O to end, then Clip" and the "Drag on the timeline…" hint). Gone after the first clip. No tip card on the first video, no welcome, no campaign chip or "N of M today" before a campaign exists, footer "Makes 1 clip to Downloads/Clipr". Clip dimmed until a part is picked.

## Canvas structure (Liam 2026-11-24, 20:37 SAST + card)
- Canvas laid out to Liam's structure research (v96): pages 00 to 08 only, one 80px gap, one row per screen with states to the right, status word in every title (APPROVED / UPDATED, not approved / DRAFT / STALE / DEPRECATED), "checked 24 Nov" on each active board. Settings drawer moved to 04 Dialogs. Redundant boards archived on 08, grouped by what replaced them. Layout script: design/src/sheets/relayout.py.
- APPROVED (card): Copy blocks, Symbols and phrases, and Channel data stay as 03.7 "Later: in the app today, not redesigned yet", tagged STALE. Not archived.

## Copy blocks (Liam picked A on a card, 2026-11-24 20:47 SAST)
Sheet: design/options/copy-blocks.png (gen29.py, option A). APPROVED: an icon-only copy button (label "Copy" on hover) beside the Transcript tab's search "Search, or click a line" opens a menu with three items: "Whole transcript" (2,418 lines with times, for your AI to find moments), "This clip's words" (the marked range's lines, for the post caption), "Source link" (full youtube.com/watch?v= link with nothing extra). "Copied" shows in place for 2 s; no toast; plain text only, nothing leaves the computer. Dropped from the old 7-block board: script lines with speakers, download ranges, used-material line, clip id and filename, the ⌘⇧C key and the separate panel.

## Channel data (Liam picked A on a card, 2026-11-24 20:54 SAST)
Sheet: design/options/channel-data.png (gen31.py, option A). APPROVED: pasting a channel link (anywhere, or in the Videos search) opens a 440px right sidebar "Channel data" (also in the Videos ··· menu): channel field with name and video count; "Top [– 100 +] by views" (long-form only, Shorts excluded); "You get" videos.csv (title, views, likes, upload date, tags, ranked by views) and transcripts.csv (every caption line with its time, for your AI to find moments); one-line estimate ("About 12 min", stop any time and the files keep what's collected); Ice "Start export"; saves to Downloads/Clipr/Channel data/<channel>, <date>; "Last export" row with Open folder. After Start the sidebar closes and the run is one row at the top of Videos ("Video 37 of 100 · about 8 min left", Stop keeps what's collected), then a finished row with Open folder. Dropped: comments.csv, Everything, All/Shorts/Long-form, What-to-collect ticks, Advanced/Start over, folder chooser, on-screen dislikes/summary notes. Owner gate in code stays. Estimates not verified against real YouTube.

## Keys (Liam, cards, 2026-11-24 ~21:02 SAST)
- R: retries the selected failed clip (flow 7). Show in Finder has no key (hover-labelled row button). ⌘R / Ctrl R is not used.
- B: ⌘B / Ctrl B only saves a marked part for later. Bare B does nothing.
- M: only drops a flag. Export's + menu 'Add a moment' has no key label (saving a marked part is ⌘B).
- N: Trim next flag (opens 30 s around the next open flag). Flow 1's 'next marker or moment' wording is superseded.
- Paste (⌘V): decided by what's pasted. One YouTube video link opens that video; rows with times (or several links with times) open Import moments; a channel link opens Channel data. Nothing asks; Esc backs out of Import.
- History empty sentence (Liam, card, 21:09 SAST): "No clips yet. Every clip you export lands here, newest first." APPROVED (03.2.14 placeholder note can be removed).
- Disk-full row wording (Liam, card, 21:09 SAST): red "There isn't enough space to save it." then "It waits here until it has somewhere to go." with a Change folder pill. APPROVED.
- Can't-download row wording (Liam, card, 21:09 SAST): red "This video is private, so it can't be downloaded." then "Your range is kept." with Show video in browser and Save for later. APPROVED.

