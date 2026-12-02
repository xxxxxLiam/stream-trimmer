# Plan: Help sidebar content

Status: drafted 2026-11-24 for Design and Renderer. Layout is Liam's pick C (logged in [workspace-decisions.md](workspace-decisions.md)): a 440px sidebar with search, five common questions, then More. Report a problem decided by Liam on a card.

## Answers (plain words, matching the app as decided on 2026-11-24)

**How do I make a clip?**
Paste a YouTube link. Mark where the clip starts and ends: press I and O, drag on the timeline, or use the scissors tool. Then press Clip. Only that part downloads, into your campaign's folder.

**Why is Clip greyed out?**
Clip needs a start and an end, and the part has to be long enough. Hover over Clip to see what's missing, for example "Set an end first: click the timeline or press O".

**Where did my clip go?**
Into your campaign's folder (you can change it in Settings, under Clips folder). While you work it's listed in Export, and later in History. Click the folder icon on its row to show it in Finder (File Explorer on Windows). If you picked an editor in the Clip menu, it opens there too.

**How do I join two parts into one clip?**
Mark the first part and press + section to lock it in. Then mark the second part. The parts show in play order with the total length, and the skipped bit in between isn't downloaded. Press Clip joined to get one file. In Markers, two flags that both have a range can be joined with Join.

**How do I get dubbed audio?**
If a video has dubbed audio, the bar at the bottom shows an audio button, such as [Original]. Click it and tick the languages you want. The sentence then says how many clips Clip will make, for example "Makes 2 clips", and you get one per language, such as "Honest Version" and "Honest Version ES", in the same folder. Clipr remembers your ticks for each campaign. To hear a dub while you watch, use the gear in the video player.

## More
- Replay tips: "Replay tips for this panel", All tips, and the Show tips switch (as in [first-use-tips-plan.md](first-use-tips-plan.md)).
- Keyboard shortcuts: the same list as the Keyboard board.
- Report a problem (Liam, card, 2026-11-24): a box for one or two lines in the user's own words, then the same automatic GitHub issue as crash reports (error, versions, cleaned log), filed by the relay into the private repo, with the same privacy line shown before sending. No GitHub account needed.
- About Clipr: version, and what's new in this version.

## Search
- A simple instant filter, with no server, index or AI. It matches the typed words against each question, its answer, the More items and the keyboard shortcut names, ignoring case and word order, and keeps the matches in the list order.
- A small synonym list catches editor words: download, export or save → "make a clip" and "where did my clip go"; merge, combine or stitch → join; dub, language or translation → dubbed audio; grey, disabled or can't → greyed out.
- No match: "No answer for that yet" plus a Report a problem link.
- Uses the same pill search component as Bank and History only if Design wants it; a plain field is enough here.
- Keyboard: focus starts in the search field when Help opens; arrows move through results, Enter opens one, Esc closes Help. No visible scrollbar; the list scrolls by keyboard.

## Keeping answers current
- The answers live in one file in the repo (help content), never inside screen code.
- Each answer lists the control labels it names (Clip, + section, Clip joined, Export, History, the footer's audio and folder buttons, Clips folder). A test checks every listed label against the app's label constants. Renaming a control without updating Help fails the check, which is how today's Clips → Export rename would have been caught.
- Any PR that changes a control label, a key or a Clip menu row updates the matching answer in the same PR. This line goes in the PR template's checklist.
- Help mentions no feature that isn't shipped. Answers for unfinished features (dubbed audio, joined from Markers) ship only with them; until then the question is left out of the list.

## Build cost (Renderer)
- Sidebar, list and answer view on the Settings sidebar pattern: small.
- Filter and synonyms: small. The label check test: small.
- Tests: each synonym finds its answer; no-match shows Report a problem; an unknown label in an answer fails the check; an unshipped feature's question is hidden.
