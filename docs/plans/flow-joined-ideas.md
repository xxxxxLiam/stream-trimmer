# Flow 3, joined sections in one download: ideas sorted into three groups (Design thread, brainstorm for Liam)

Weighting, as Liam asked: mentor advice first, then the ICP. Cost: S = small, M = medium, N = needs a new surface.
Sources: TG-nnnn = Tim Gabe note. Vault ids = mentor_vault.db lessons: Alex 2320, 347, 151 (Alex Hormozi); Vusi 4633 (Vusi Thembekwayo); SHK 5211 (School of Hard Knocks). ICP = docs/plans/icp.md. CL = CLAUDE.md rules. LD = Liam's decisions in flow-joined-sections-decisions.md.
Not verified against real YouTube, real editors or real clippers. Nothing here changes Liam's decisions until he confirms.

## What the mentors say, in short
- Do one thing so well that nobody else is near it: start narrow, execute excellently (Alex 2320); build parts that cannot be compared on price alone (Alex 347); zig where others zag (SHK 5211). Joined sections is that edge (ICP).
- Do not keep polishing the product while the way it reaches the customer is weak (Vusi 4633). So the handoff to the editor and the file's quality matter as much as the chips.
- Fewer choices, a good default, remove decision points (TG-0296, 0385, 0397, 0367). Explain every wait and every failure (TG-0381, 0286). Show the cost before a mistake, and cover undo, status and error help (TG-0380, 0392). A trial that lowers risk builds trust (Alex 151), which is what Play joined does.

## Step 1: Add a section
| Idea (plain words) | Group | Cost | Support |
|---|---|---|---|
| + section button and key: the current in and out become a section in the strip | Core | S | LD; TG-0397 |
| Join from markers: tick several markers or ranges and press Join | Core | S | LD; builds on the M-key loop (core-loop step 2) |
| One section is just a normal clip. The strip only appears when a second section is added, so there is no "joined mode" to choose | Core (add) | S | TG-0296, 0367; ICP "familiar downloader" |
| Shift-drag on the timeline | Priority (was Core) | S | Hidden gesture, nobody finds it alone (TG-0385); a power move, not the first route |
| Each new section snaps to word starts and ends like single clips, so a seam never cuts a word | Priority | S | core-loop step 3 word snap; ICP "done well" |
| New section starts with the same handles (about 1s buffer) as a single clip, so joined and single clips feel the same | Priority | S | TG-0367 (better default) |
| Paste times as text ("0:00-0:05, 1:00-2:00") to add several sections at once | Later | M | ICP: clippers get timestamps from agencies or briefs; not confirmed |

## Step 2: Arrange
| Idea | Group | Cost | Support |
|---|---|---|---|
| Chips in play order with length and a running total | Core | S | LD |
| Drag a chip to reorder, and the same by keyboard: focus a chip, Alt/Option+Left or Right moves it, Delete removes it, Enter jumps to it on the timeline | Core (add the keyboard route) | S | LD; CL (keyboard route to everything); ICP editors want a hook first |
| A new section goes to the end of the strip, not by time. One quiet "Sort by time" button | Priority | S | TG-0367 (one default); ICP example 0:00 then 1:00 |
| Remove a chip, then "Removed. Undo" for 8 seconds, also Cmd/Ctrl+Z | Priority | S | TG-0392; same 8-second undo as Clip (core-loop step 4) |
| Chip shows its start time on the video ("1:00") so two similar lengths are told apart | Priority | S | TG-0381 (say what is happening) |
| Nudge after 8 or more sections: "That is a lot of parts. Fine, but it is hard to fix later." Never blocks | Later | S | TG-0380 (warn about costly mistakes); ICP quotas are small, so it is rare |
| Save a joined set as a template (for example a recurring intro plus a clip) | Later | N | Needs a saved-sets surface; ICP shows no repeated pattern yet |

## Step 3: Join (preview and the seam)
| Idea | Group | Cost | Support |
|---|---|---|---|
| Play joined plays every section back to back | Core | M | LD; Alex 151 (try before you commit) |
| Plain hard join, no fade, no per-join setting | Core (keep) | S | LD; TG-0367; editors add their own transitions |
| Seam is frame exact, and the joined file is cut where marked, not at the nearest keyframe. See Core challenge | Core (add) | M | ICP "good enough to win views"; Vusi 4633 |
| Hard join, but a tiny audio smoothing (a few thousandths of a second) so there is no click. Not a setting, not a fade | Priority | S | TG-0376 (small details build trust); LD keeps "no fade" in the editor's sense |
| Seam ticks in the Play joined bar, and a key to jump to the next seam | Priority | S | TG-0397; keyboard route (CL) |
| Preview says "Preview. The file is joined with no gaps" if the player stutters at a seam | Priority | S | Vusi 4966 (promise only what you hit, as cited in flow-first-run-ideas); TG-0381 |
| "Loop this seam": two seconds before and after the join, repeating | Later | S | Useful for checking a cut by ear; ICP: ear is how people judge (core-loop step 2) |
| Joined clip as audio only, or a fade/dissolve option | Later | M | Not in ICP; fade is against LD |

## Step 4: Download
| Idea | Group | Cost | Support |
|---|---|---|---|
| One joined file, no part files left in the folder | Core | S | LD; TG-0397 |
| Before and during: "1:12 of a 2:14:30 video. About 2% of it." Counts the time saved | Priority | S | ICP pain 1 (hours of video to use seconds); TG-0380 (show the number upfront) |
| Progress reads "Part 2 of 4", and if one part fails only that part retries (auto-retry like single clips) | Priority | M | TG-0381, 0278, 0286; core-loop step 4 retry |
| File is a plain MP4 with constant frame rate, so CapCut, Final Cut and Premiere all open it with no re-link or sync drift | Priority | M | ICP editors equal; Vusi 4633. Cannot be checked on Linux for Final Cut (CL) |
| Same name rule: name = file = video title = Final Cut project, two words, quiet numbers for repeats. Folder per campaign applies too | Core (add) | S | core-loop step 4 naming and Folder per campaign |
| "Clip and open in editor" works on a joined clip exactly like on a single one | Priority | S | core-loop step 4; handoff is Mac only |
| Mac and Windows: file name checked for characters Windows refuses and for very long paths; Open in editor button shows only for editors the computer has | Priority | S | ICP both first-class |
| Seam times written into the file as chapter markers so the editor can see where the parts meet | Later | M | Nobody asked; whether each editor reads them is not verified |

## Step 5: In the list
| Idea | Group | Cost | Support |
|---|---|---|---|
| One row: name, "3 sections", total length; click to open the parts with their times | Core | S | LD |
| Edit sections re-opens the chips on the timeline. Re-download replaces the file only after the new one is finished, so a failure keeps the old file | Core, but build last | N | LD (biggest build); TG-0286 |
| Click a part to play just that part | Priority | S | TG-0319 (remove friction) |
| Row is searchable by its parts' times and shows "Not yet in editor" or "In editor" like single clips | Priority | S | ICP: many campaigns a day |
| Row counts as one clip for the campaign's daily quota | Later | N | ICP quota per campaign; needs a quota surface that is not decided |
| Duplicate a joined clip as the start of a similar one | Later | M | Same value as templates, cheaper; unproven |

## Core challenge
Liam asked for Core to be re-checked. Short answer: the idea is right, but the list mixes essentials with one hidden gesture and one very large build, and it leaves out what makes a joined file trustworthy.
- **Keep.** + section, join from markers, chips with lengths and total, remove, drag reorder, Play joined, hard join, one file, one row with parts. These are the edge (ICP, Alex 2320, SHK 5211) and each is small.
- **Move down: Shift-drag.** It is a hidden gesture. Join from markers already covers the fast route. Move to Priority (TG-0385).
- **Build last, not remove: Edit sections.** It is the largest build (N). A first release can show the parts and times and let the user rebuild the clip; Edit sections follows. Do not let it delay the join itself (Vusi 4633: the product is not the whole job).
- **Add: frame exact seam.** "Hard join" must mean cut where marked, not at the nearest keyframe, or two sections can shift by a second and the clip is wrong in the editor. This is the cost hidden under "plain hard join" (M, may mean re-encoding the joined file; Engine to confirm).
- **Add: one section is a normal clip.** The strip appears on the second section. No mode to choose, so single clips stay as fast as today. This protects the "more clips per hour" test.
- **Add: keyboard route for chips** (CL says anything scrollable or hidden needs one; the same holds for chips). Reorder, remove and jump by keys.
- **Add: same name rule, folder per campaign and Open in editor must work on a joined file.** Otherwise joined clips are the one kind that breaks the handoff.
- **Check the "no fade" wording.** Keep it as no visible fade or setting, and allow a silent audio click guard (Priority). Ask Liam to confirm this is not against his intent.
- **Open question for Liam.** Section order: new sections append in play order (recommended), or sort by time? Hooks go first in many clips, so append is likely right, but he knows his clippers.
