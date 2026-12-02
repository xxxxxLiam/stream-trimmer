# Core loop flow: Liam's decisions (Design thread, 2026-11-23)
Flow 1 on the Flows page is a DRAFT drawn before these decisions. Redraw it from this log once all steps are answered.

## Step 1: how a link gets into Clipr
- Visible link box on first run, then paste-anywhere takes over (Liam, in words).
- Ways to start the loop (card): everything except search inside Clipr. That means: link box, paste anywhere, drop a link on the window or dock icon, paste many links as tabs, recent videos list, one-tap clipboard prompt on focus, "Open in Clipr" button on the YouTube page (browser extension, sends the video and the current time).
- For Planning first (new surfaces): the browser extension and the clipboard prompt. Small builds: drop, many links as tabs, recents.

## Step 2: how the user finds the moment (context from Liam)
- People mostly watch and listen to the video and set in and out points by ear. The transcript is a helper, not the main way.
- YouTube transcripts often come with duplicated lines (rolling captions, repeated only to carry accurate word timestamps), so a clean script cannot be built from the transcript alone.
- Content mixes: mostly speaking (podcasts), some vlogs and action footage where the usable content falls between the spoken lines.
- Wants many helpful features but a healthy balance: too many confuse. Mentor basis: Tim Gabe TG-0296 (Hick's law), TG-0385 (reveal complexity only when needed, optimise the common case), TG-0397 (remove decision points that add no value), TG-0319 (remove micro-friction), TG-0367 (fewer choices, better default), TG-0045 (subtract).
- DECIDED step 2 (Liam, card): the Find step is "watch and mark". Always: big player, space to play and pause, click the timeline, I and O set ends while playing, arrow-key nudge by a second, loop preview of the range. On by default and quiet: speed keys (1x, 1.5x, 2x), quick marker key (M) with ticks and review, one-second pre-roll on I (footer setting), chapter ticks. Transcript pane stays optional, duplicates merged (Engine). No thumbnail strip for now, no waveform (needs the audio stream).

## Step 3: the Mark step (Liam, card)
- DECIDED: everything offered. Always: draggable range ends with length shown, arrow nudge, loop preview, Cut disabled with the reason until valid. On by default, quiet: joined sections (+ section), handles (about 1s buffer at both ends, per campaign), a marker opens a range of 30s then follows the length of the last clip, already-cut ticks on the timeline, word snap (I to the start of the word, O to just after it, modifier key to place freely; off when no word timings). Also: a zoomed edge editor for frame-exact trims. Keep it on demand (a key or double-click on an end) so it adds nothing to the screen until asked.
- For Engine: word-level timings and duplicate merge; handles on the cut.

## Step 4 addition: naming each clip (Liam, in words)
- Every clip gets a name. Liam keeps it to two words maximum, and at least a title. The name is the video title and also the project title when the clip is imported into the editor automatically (his editor is Final Cut Pro). Keep that.
- Implied: the editor project name equals this name exactly, no clip id pattern in it. For flow 6 (handoff) and Engine.
- DECIDED naming (Liam, card): the new clip row opens with its name field focused while the cut runs; Enter accepts, empty Enter keeps an automatic name. Plus suggested two-word names from what was said in the range, recent names as you type, quiet numbers for repeated names (for example "Honest Version 2"). A counter "2 of 2 words" nudges but never blocks. One name = file name = video title = editor project title. Renaming later changes the file and the editor project name together.
- STILL OPEN at this point: Cut-step helpers card (retry, undo, cut all markers, notify, open in editor) and the word for the Cut action (Clip, Cut or Download).

## Step 4: Cut (decided by Liam)
Helpers chosen: "Those plus notify and open in editor".
- Cut and keep playing (the video does not pause or jump).
- Auto-retry on a failed cut.
- 8-second undo after a cut.
- Folder per campaign.
- "Cut all markers" button, shown only with two or more markers.
- Notification when the queue finishes.
- Second button "Cut and open in editor" (overlaps flow 6, handoff).
- Button name: "Clip" (Liam chose it on the card; the button and the step are both called Clip).

## Step 5: Next (decided by Liam)
Chose "Also load the next video": after Clip the video keeps playing and the clip shows as done; a key jumps to the next marker or chapter; when a video is finished, the next one from the queue is offered (one key, "Next video"). Depends on the queue from flow 3 (bulk import), so draw it there too.
Core loop decisions are now complete: next action is to redraw FlowCoreLoop.dc.html from this log.

## Regrouped by priority (Liam's request, 2026-11-24)
Board redrawn into Core (perfect first), Priority add-ons (on by default, quiet) and Later add-ons (wait or need a new surface), based on the ICP pains and Tim Gabe (TG-0385, 0397, 0296, 0367, 0319). Core includes joined sections, folder per campaign, name = file = editor project. Transcript pane and chapter ticks sit in Later because the ICP did not confirm scrubbing as a pain. Liam to confirm the grouping.
