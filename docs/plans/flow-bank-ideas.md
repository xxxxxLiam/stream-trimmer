# Flow 4, the bank of clips to come back to: ideas sorted into three groups (Design thread, brainstorm for Liam)

Weighting, as Liam asked: mentor advice first, then the ICP. Cost: S = small, M = medium, N = needs a new surface.
Sources: TG-nnnn = Tim Gabe note. Vault ids = mentor_vault.db lessons: Alex 981, 934, 1560, 1697, 1729, 3653 (Alex Hormozi). ICP = docs/plans/icp.md. CL = CLAUDE.md. LD = Liam's decisions in flow-bulk-bank-decisions.md.
Not verified against real YouTube, real editors or real clippers. Nothing here changes Liam's decisions until he confirms.
Frame (LD): the bank is a record of moments to come back to, not a bulk downloader. Download all stays lowest priority.

## What the mentors say, in short
- Retention is the cheapest growth, and it compounds (Alex 981). The bank is the reason to reopen Clipr when no new video has dropped.
- Habits stick when tied to something already done every day, not to reminders (Alex 934, 1560, 1729; TG-0314). So the bank sits where the user already is, with no pings.
- A long list nobody pulls from is dead weight (Alex 3653: 200 ideas, 3 used). So the bank must surface the few next moments, not just store.
- Make the stored investment visible (TG-0322), keep it keyboard first with firm opinions (TG-0317), let the next real task deliver the value (TG-0306), hide the total when it is long (TG-0301).
- Fewer choices, a good default (TG-0296, 0367, 0385, 0397); explain waits and failures (TG-0381, 0286); show cost before mistakes, cover undo and status (TG-0380, 0392).

## Step 1: Import a list
| Idea | Group | Cost | Support |
|---|---|---|---|
| Paste timestamps, drop .txt or .csv, paste sheet rows (video, campaign, times) | Core | M | LD; ICP agencies send briefs |
| Guess the columns by their content, no mapping screen. Only ask when truly unclear | Priority | S | TG-0296, 0367 (remove decision points); ICP not technical |
| Accept any time style: 1:02:10, 62:10, 1h02m, "1:00-1:30", and a bare YouTube link with t= | Priority | S | ICP not technical; TG-0397 |
| Paste anywhere in the app (Cmd/Ctrl+V on the bank) opens the check, no Import button to find | Priority | S | TG-0385 (make the common task fast); TG-0317 |
| Import with no campaign picks the one last used and says so | Priority | S | TG-0367 (better default) |
| Import a whole Clipr bank back from a file (pairs with export in step 3) | Later | M | Alex 3653 style loss fear; see backup |

## Step 2: Check the import
| Idea | Group | Cost | Support |
|---|---|---|---|
| Checked rows with reason per problem, edit in place, bank only good rows, keep the rest | Core | M | LD; TG-0286 (repair failures well) |
| Rows with the same video and overlapping times are marked "Already in the bank" and skipped, with a link to the old one | Priority | S | TG-0380 (warn before a mistake); ICP quotas, no double work |
| Needs no network at first: rows are banked with the link and times, titles and lengths fill in quietly after. A row never waits on YouTube | Priority | M | TG-0381; CL (YouTube not always reachable); not verified |
| Times past the video's end, or a private or removed video, say so in plain words on the row | Priority | S | TG-0286, 0381 |
| Undo the import for 8 seconds, same as Clip | Priority | S | TG-0392; core-loop 8-second undo |
| Preview of the whole list as it will look in the bank, grouped by campaign | Later | S | Unproven; the check already shows it |

## Step 3: The bank list
| Idea | Group | Cost | Support |
|---|---|---|---|
| One list grouped by campaign, done or waiting, filter, search, done-of-total | Core | M | LD; TG-0322 (show what is stored) |
| Default view is "Waiting" only. Done moments fold away under a quiet "Done (12)" line | Priority | S | Alex 3653 (surface the few); TG-0367 |
| Videos with unfinished moments first, each row "Interview name, 3 waiting, oldest 9 days" | Priority | S | LD "videos he has not finished" |
| Banked moments survive a deleted, private or region-locked video: row stays with the name, times and note, marked "Video unavailable", and Clip is off with the reason | Priority | M | Alex 981 (do not lose what they built); TG-0286 |
| A moment gets a quiet "Old" tag after 30 days waiting, so a stale one is a choice, not clutter | Priority | S | TG-0380; Alex 3653 |
| Archive instead of delete: removed moments go to Archive for 30 days, with Restore | Priority | S | TG-0392 (undo); Alex 981 |
| Hundreds of moments stay fast: list is windowed, groups collapse, search is instant, done-of-total hides when large | Priority | M | TG-0301 (hide long totals); CL (keyboard to all content, no scrollbar) |
| Move a moment, or a whole video, to another campaign | Priority | S | ICP campaigns stay separate; mistakes in import |
| Back up and export: a file in Documents named by date (CSV that opens in a sheet), a "Back up bank" button in settings | Later | S | TG-0322 (no lock-in); Alex 981 |
| Download all for a campaign or a video, with the count and total length first | Later (lowest) | S | LD; TG-0380 |

## Step 4: Pick a moment
| Idea | Group | Cost | Support |
|---|---|---|---|
| Open bank, pick, quick look at the range, Clip. Suggested next = oldest unfinished per campaign | Core | M | LD |
| Quick look plays only the banked range from the video, with the handles, no full open | Core (check) | M | LD; ICP pain 1. Needs a way to play a range without the whole video, Engine to confirm |
| Keyboard route: Up and Down through moments, Space to look, Enter to Clip, S to skip to the next, D to mark done | Priority | S | TG-0317; CL keyboard route; Raycast rhythm |
| After Clip, the next suggested moment is already highlighted, so a session is Enter, Enter, Enter | Priority | S | TG-0385, 0397 (fewer steps); ICP quotas |
| Clip from the bank never re-analyses: uses banked times, name and campaign folder, skips every setting | Priority | S | LD; core-loop naming |
| A banked range opens in the full video editor view when the user wants to nudge the ends, and the new times are saved back | Priority | M | Reuses the core timeline; TG-0381 |
| Suggested next follows today's schedule slot (topic and tier) when a schedule exists | Priority | M | LD tracker; see step 6 |
| Note per moment, one line ("hook is the story at 4:10"), shown in the list and searchable | Priority | S | LD tracker has notes; ICP many campaigns, memory fails |
| "Looks like this moment is no longer here" check against the transcript when a video was re-uploaded or trimmed | Later | M | Not verified; rare |

## Step 5: Getting moments in while working
| Idea | Group | Cost | Support |
|---|---|---|---|
| Save for later next to Clip | Core | S | LD (assumed) |
| Markers (M) bank themselves, and a banked marker shows a small mark on the timeline | Core | S | LD (assumed); core-loop markers |
| Mark a video finished, so it leaves the to-do list | Core | S | LD (assumed) |
| Leaving a video with unbanked markers or an open range asks nothing and just banks them. Quietly says "3 banked" | Priority | S | Alex 981 (never lose work); TG-0392; TG-0367 |
| Clip also banks the moment as done, so the bank is also the record of what was made | Priority | S | LD "Made" line in the tracker; Alex 3653 |
| Finish when all moments are done offers "Mark video finished?" once, never again for that video | Priority | S | TG-0296 (one clear action) |
| New-video nudge: a line at the top of the bank when a creator with banked moments has a new upload. No pings, no badge on the dock | Later | M | Alex 934, 1560 and TG-0314 (reminders fail; tied to what they already do); needs a creator check, so network and a new surface. Liam's typical case |
| Banking from the browser or a link pasted outside Clipr | Later | N | Not in ICP |

## Step 6: Schedule
| Idea | Group | Cost | Support |
|---|---|---|---|
| Optional topic and tier on a moment; quiet weekly schedule (day, time, topic, tier); suggested next follows today's slot; import from a pasted sheet | Core (but all optional and tucked) | N | LD (decided) |
| Everything works with no schedule at all. No empty schedule screen, no setup step | Priority | S | ICP "familiar downloader"; TG-0306 |
| Topic labels are free words the user types once, then picked from a short list. No fixed list | Priority | S | TG-0367; ICP campaigns differ |
| Today's slots shown as one quiet line in the bank header ("Today: 18:30 Sports, tier 2, 1 of 2 done") | Priority | S | TG-0322 (visible progress); ICP quota per campaign |
| When no waiting moment matches today's topic and tier, falls back to oldest unfinished and says so | Priority | S | TG-0296; TG-0381 |
| Missed slot rolls to tomorrow with no scolding, no red | Later | S | TG-0314 (guilt does not build habits) |
| Weekly rotation rule (no same topic two days running) as a hint | Later | M | LD tracker lanes; creator-specific |
| Export a week as a file or calendar | Later | N | Not asked |

## Cross-cutting
| Idea | Group | Cost | Support |
|---|---|---|---|
| Empty bank says one thing and one action: "Moments you save for later wait here. Press S on a video to save one," with Paste a list beside it | Priority | S | TG-0296 (empty states steer to one action); TG-0306 |
| Bank stays on the computer, in a plain file in the app folder. Settings says so in one line, no account | Priority | S | ICP solo; Alex 981 (trust) |
| Paths and names are safe on Mac and Windows: file names checked, campaign folder names stripped of bad characters, long paths shortened | Priority | S | ICP both first-class |
| Bank is reachable from the first screen in one click, not a menu depth, and the video link field stays the main thing | Priority | S | ICP "extras visible, not in the way"; Alex 934 |

## Core challenge
Liam asked for Core to be re-checked. Short answer: the list is right in shape, but four things in Core are more than the first release needs, and one thing that makes the bank trustworthy is missing.
- **Keep.** Paste or drop to import, checked rows, one list by campaign, pick and Clip, Save for later, markers bank themselves, mark finished. Small and match the typical case.
- **Move down: Download all.** Already Later, correctly. Keep it last (LD).
- **Move down: filter by video and by status, and done-of-total.** Keep search and a Waiting default in Core. The other filters are Priority, because Waiting by default covers most opens (TG-0367, 0385). Done-of-total hides when large (TG-0301).
- **Move down: the schedule from Core to Priority, with the one optional field.** Step 6 is an N build and Liam says not everyone uses it. Ship topic and tier as plain optional fields first, and the weekly schedule after. Until then suggested next is oldest unfinished per campaign (LD). Do not let it delay the bank itself (Vusi 4633 as cited in flow-joined-ideas).
- **Move down: import from a pasted sheet with column mapping.** Keep paste, .txt and .csv in Core, but with guessed columns, no mapping screen.
- **Add: banked moments survive an unavailable video, and archive instead of delete.** A record of moments that can vanish silently is not a record. Both small to medium and protect the one reason to reopen the bank (Alex 981).
- **Add: quick look must not mean opening the whole video.** If the range can only be viewed by loading the full video, the key promise "no re-watching" breaks. Engine to confirm.
- **Add: keyboard route through the bank.** CL asks for a keyboard route to everything, and hundreds of moments without a scrollbar need it.
- **Add: duplicate check on import and on Save for later.** Without it a 3-hour campaign of repeated pastes fills the bank twice.
- **Open questions for Liam.** (1) Should Clip mark a moment done on its own, or should he mark it? Recommended: on its own, undoable. (2) How many days before a waiting moment is "old"? Recommended 30. (3) Is the new-video nudge wanted at all, given Clipr does not watch channels today? Needs a decision before any build.
