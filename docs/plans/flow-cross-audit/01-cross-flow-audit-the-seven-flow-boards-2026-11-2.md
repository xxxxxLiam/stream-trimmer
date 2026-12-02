# Cross-flow audit: the seven flow boards (2026-11-24)

Read: icp.md, the seven decision logs, six ideas files, the seven Flow boards (text only) and Keyboard.dc.html. Tim Gabe notes were read in the raw file (uploads/hearth/dcf6…094, 429 lessons); vault ids were checked in mentor_vault.db (all cited ids exist and say what the ideas files claim). Boards: CL = FlowCoreLoop, FR = FlowFirstRun, J = FlowJoined, B = FlowBank, CD = FlowCampaignDay, H = FlowHandoff, BR = FlowBreaks. Tiers: Core / Priority / Later.
Nothing here is verified against real YouTube, real editors, Windows, or real clippers. Changes nothing until Liam confirms.

## 1) Contradictions between flows

**Same feature in two tiers**
| Feature | Where, and which tier | Pick |
|---|---|---|
| Quota count "2 of 2 today" | CL Later; B Priority; CD Core | CD Core; CL and B point to it |
| "Use the link you copied?" (clipboard offer) | CL Later; FR Priority | One tier. Priority, shown in the box only (never a popup) |
| Quiet numbers for repeated names ("Honest Version 2") | CL Later; H Priority; Liam decided it as part of naming | Core, with the name rule (it is one rule) |
| A range drawn for you (30 s) | CL Later (marker opens 30 s); FR Priority (first range drawn) | One rule, Priority, in CL; FR reuses it |
| Retry once by itself, then a plain reason | CL Core; FR Priority; BR Core | Core, defined once in BR |
| Editor remembered per campaign | CD Priority; H Later | Later (no proof one user mixes editors) |
| Sending a day's or a video's clips to the editor | CD Priority "export today's clips"; H Later "send all of a video", "one clip at a time is the norm" | Later, in H only; drop the CD row |
| Campaign folder | CD Core "clips go to that campaign's folder" and CD Priority "default folder per campaign" | Core once; drop the Priority copy |
| Copy details | BR Core (privacy rule) and BR Priority (shown only when the problem stays) | One Core row with both parts |
| Joined clip counts as one for the quota | J Later "needs a quota surface"; CD Core counts clips made | Core in CD: a joined clip counts as one |
| Edit sections | J Core, but marked "build last" | Priority: Core means "perfect first" |

**Same thing decided two ways**
- **Renaming after handoff.** CL: renaming changes the file and editor project together. H Priority: warn before a rename breaks the project's link. Fix: rename always changes the file; the editor project follows only where confirmed per editor, otherwise warn. Unverified.
- **No match for the slot.** B Core: suggested next = oldest waiting moment. CD (Liam): nothing fits means "bank from another long video", no fallback. B ideas also proposed "fall back to oldest and say so". Fix: oldest waiting applies only when the campaign has no schedule; with a schedule, nothing fits = the CD sentence. Write that on both boards.
- **Ask for the editor again.** FR and H decisions: asked once. H Priority: "ask once more, then never" (open for Liam). Recommend: once (TG-0397). **Signed-in YouTube:** Liam chose it (BR step 2), but the BR board moved it to Later because of the audit. That overrides a decision, so Liam needs to confirm it.
- **Send report.** BR ideas file still says Send report is "Never" (written before Liam's correction). The BR board says the report goes to "Liam's private repo"; the decision log says which repo is still to confirm. The board claims more than was decided.
- **The Keyboard board is from before the decisions.** It still calls the step "Cut", uses ⌘F for Find and Next, and nudges by 0.25 s. CL decided "Clip", N for Next, and a one-second nudge.

**Names that differ for the same thing**
| Thing | Words in use | Use |
|---|---|---|
| The main action | Clip (CL, FR), Cut (Keyboard board, CL log "Cut all markers", FR ideas "Cut and open in editor"), Download (J step 4) | **Clip** everywhere, including "Clip all markers" and "Clip and open in editor" |
| Saving a moment for later | Save for later (B), bank them (BR), Bank from a new video (CD) | Button **Save for later**; the place is **the bank** |
| A piece of a joined clip | section (J log, CL), part (J board, "Part 2 of 4"), chip | **section** in the UI; "chip" is designer talk only |
| Status of a moment | waiting / done (B), made (CD, tracker) | **waiting / made**. "Done" is already used by "Done for today" |
| Folder button | Show in folder (BR, H, B), Show in Finder / File Explorer (FR) | **Show in Finder** on Mac, **Show in File Explorer** on Windows, everywhere |
| Editor tag | In editor; Not yet in editor (J ideas); Not yet (J board) | **In editor**, and nothing when the clip was not sent |
| Page title | All seven boards have `<title>Flow, the core loop</title>` | Give each board its own title |

**Mac and Windows wording:** B shows only ⌘V (others show ⌘V and Ctrl V). J says "Alt+arrows" (Mac users read Option). CL says "drop on the dock" (Windows has the taskbar). FR asks for the editor at the first drag-out, but on Windows that would offer Final Cut, which Windows does not have, and handoff that does not work yet (H).

**Keys that clash or have no key**
| Problem | Where |
|---|---|
| Arrow nudge: 1 s (CL) vs 0.25 s and ⇧← one frame (Keyboard). J also uses Alt/Option+arrows to move sections | CL, Keyboard, J |
| S: "skip to next" in the bank vs "Press S on a video to save one" (B ideas, empty bank) | B |
| Enter: picks and Clips in the bank, accepts the name field (CL naming), and the "Enter, Enter, Enter" bank rhythm. One press could both name a clip and start the next one | B, CL |
| ⌘Z / Ctrl Z: undo a clip (8 s), undo removing a section (J), restore a cleared range (Keyboard). Three meanings | CL, J, Keyboard |
| Paste (⌘V): opens a video (CL), many links become tabs (CL), and a list of times opens the import check (B) | CL, B |
| Speed keys "1, 1.5, 2" (1.5 is not a key). No key given yet: + section, Join, switch campaign, Clip and open in editor, place freely (word snap), zoomed edge editor, Next video, B ("bank") vs Next suggestion | CL, J, CD, H |

## 2) Redundancies
| Repeated thing | Flows | Intentional? | Helps ICP? | Do |
|---|---|---|---|---|
| "That link is a playlist" sentence | CL, FR | Yes (FR reuses CL) | Yes | Keep; FR says "same as CL" |
| Auto-retry, plain reason, Retry | CL, FR, J, H, BR | Partly | Yes | Merge: one failure rule in BR, others point to it |
| Duplicate / overlap checks (already-clipped ticks; duplicates on import; on Save for later; before a second download; overlap on chips; material-used check) | CL, B, BR, J, CD ideas | No, grew separately | Yes (wasted downloads is pain 1) | Merge into one "You already have this" rule. Keep J's overlap warning as its own case |
| Reopen where you were | CD Core "resume", BR Core crash reopen, FR Later welcome-back, CL Later recents | No | Yes (hour-long podcasts) | Merge: one "always reopen on the same video and moment" in CL Core, used by CD and BR; drop welcome-back |
| Lists of today: today's clips (CD Core), end-of-day summary (CD), today's failures (BR Later); a today line in the bank header (B ideas) and under the link box (CD) | CD, BR, B | No | Partly | One today line, under the link box only, opening one Today list with made, waiting and failed |
| No connection, link kept (FR Priority, BR Core); tool check at open (FR Core) and quiet tool update (BR Core) | FR, BR | Partly | Yes | Define both in BR; FR shows them on first open |
| Suggested next | B Core and Priority, CD Priority, today line | Yes | Yes (Liam uses it daily) | Keep; define the rule once in B (see section 1) |
| 8-second undo (CL, J, B, CD); name = file = project (CL, J, H, B); Clip and open in editor (CL, FR, J, H); queue-finished notice (CL, FR, CD); bank offer when a video fails (BR, B) | as listed | Yes | Yes (open in editor helps Mac users only) | Keep all. Define each once (undo and naming in CL, editor in H, bank offer through Save for later) and point to it |

## 3) Gaps (one flow assumes, no flow defines)
- **Making a campaign.** CD shows the today line "once a first campaign exists". FR says campaigns come "later". B imports a campaign column. No flow says how one is made (name, folder, quota, schedule) or whether an import makes new campaigns.
- **The campaign picker before any campaign exists.** CD puts it beside the link box in Core; FR's first screen has none. Say: hidden until a first campaign exists.
- **The queue.** CL "Next video from the queue" says it "needs the queue from flow 3". Flow 3 is joined sections, and bulk is flow 4, where the bank is moments, not videos. Tabs (many links) are another candidate. Nobody defines the queue. Also "queue finishes" means the download queue, a different thing.
- **Clips list vs bank.** Are a made moment in the bank and a row in the Clips list the same record? B ideas say Clip should also mark the banked moment made, but that is not on the board. CD's count depends on the answer.
- **Joined moments in the bank.** The tracker and the B log say a banked moment can have several ranges. J never mentions the bank, and B never shows a joined moment.
- **Padding.** Tracker ranges carry about 10 s padding; CL handles add about 1 s. Do imported times get handles on top?
- **Quota without a schedule.** Where is the quota set if the user has no schedule? CD says quota and schedule are optional "inside" a campaign, but nothing draws that. Nor does any board show how a rating looks on a row (B: "the scale is whatever the import supplies").
- **Windows handoff.** ICP: both computers are first-class. H: Mac only, hidden on Windows. Windows users get drag-out only. Liam should know it is a real gap, not a footnote.
- **Settings.** Pre-roll, 9:16, editor choice, the schedule and folders all "live in settings". No flow board shows settings (EditorSettings.dc.html exists; not checked against the flows).
- **Keyboard routes** (CLAUDE.md, no scrollbars): drawn for sections, the bank and failed rows, but not for the Clips list, the Today list or the import check.
## 4) Tim Gabe check
His balance rule (Liam's wording: always there / on by default but quiet / optional in one place) is not a single TG lesson. It is drawn from TG-0385 (reveal complexity only when needed), TG-0367 (fewer choices, better default) and TG-0296/0397. **The boards answer a different question.** Core/Priority/Later says *when to build*, not *where it lives on screen*. "Later" is not "optional in one place". Add a second tag to each item: **Always / Quiet / In settings**.
| Tim would | What | TG |
|---|---|---|
| Cut | Core lists are long (CL 18, FR 16, B 16, J 14, CD 14, BR 14). Move to Priority: B "columns carry rating, topic, tier" (most users never import AI ratings), CD "today's clips listed", J "Edit sections" | 0385, 0045 |
| Cut | Asking for the editor a second time; CD's three settings per campaign (colour, folder, editor). Keep the folder only | 0397, 0367 |
| Cut | Two suggested-next rules on screen. Show one "Next up" with a short reason ("matches tonight's topic") | 0367, 0296 |
| Move | Real progress and time left on a clip row is Priority in FR and missing from CL Core. Make it Core in CL: the wait is the product | 0381, 0278 |
| Move | H "Sending to Final Cut" status line from Priority to Core: it is the only wait in handoff | 0381, 0392 |
| Move | Today line, picker, "No ads" line, folder line and offline line all sit near the link box. Allow at most two at once on the first screen | 0296, 0377, 0308 |
| Add | A visible reason when a clip waits for the quiet tool update ("Updating download tools, about 20 s") | 0381, 0286 |
| Add | One word list and one key map across all boards (section 1): consistency builds trust and muscle memory | 0060, 0386, 0405 |
| Add | Key printed next to every button that has one, as the Keyboard board says, so mouse users learn the keys | 0317 |
| Keep | No streaks or reminders, and "1 behind" stays quiet and can be cleared (0343, 0314, 0316, 0293). Hide done-of-total when it is long (0301) | as listed |

