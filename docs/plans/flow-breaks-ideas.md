# Flow 7, when something breaks: ideas sorted (Design thread, brainstorm for Liam)

Weighting as Liam asked: mentors first, then the ICP. Cost: S small, M medium, N new surface. Groups: Core (re-checked, not assumed), Priority (on by default, quiet), Later, Never.
Sources: TG-nnnn = Tim Gabe note. Vault ids: Alex 141 (state the downsides first, so claims are believed), Alex 2218 (small promises kept early build trust), Alex 845 (a calm fix for waiting beats a technical one), Alex 48 (one platform is one point of failure), Vusi 4966 (promise only what you hit), Vusi 4997 and 4281 (reliable, convenient, responsive), Vusi 4690 (how a failure feels matters more than the fix), Vusi 4527 (a spike in complaints is a strain signal), School of Hard Knocks 5201 (trust claims you cannot back up). DEC = flow-breaks-decisions.md. ICP = icp.md. CL = CLAUDE.md.
Honest limits: the vault has nothing on crashes, updates, logs or diagnostics, and little from School of Hard Knocks on this topic, so those rows lean on Tim Gabe and the ICP. Nothing here is verified against real YouTube, real antivirus, or macOS and Windows prompts (CL: cloud sessions cannot reach YouTube; "not verified against real YouTube").

## Step 1: Downloads stop working (YouTube changes)
| Idea | Group | Cost | Source |
|---|---|---|---|
| Plain sentence ("YouTube changed something. We are fixing it.") plus Retry, range kept | Core | S | DEC; TG-0286, 0392 |
| Quiet self-update of the download tools, one retry, never a loop; after that the row stays failed until the user taps Retry | Core | M | DEC; Vusi 4966; ICP not technical |
| Failed update rolls back to the working tool, so a bad update never leaves the app worse than before | Priority | M | Vusi 4997 (reliable); TG-0392 |
| Copy details only after the problem stays, with a plain "Copy and send this to Liam" line | Core | S | DEC; ICP no jargon |
| Sentence admits the truth up front: "This happens when YouTube changes. It is not your link or your computer" | Priority | S | Alex 141; Alex 48; TG-0286 |
| A "Tools are up to date" line in settings, with the last check time and a Check now button | Later | S | TG-0381 (status is the product); CL (set-once items go in settings) |
| A visible "Updating tools" animation or progress bar every time | Never | S | TG-0397; the update is meant to be invisible |

## Step 2: One video cannot be downloaded
| Idea | Group | Cost | Source |
|---|---|---|---|
| One sentence on why (private, age-restricted, members-only, removed), link kept, Show video in browser | Core | S | DEC; TG-0381, 0392 |
| Offer to save the marked moments in the bank to try again later | Core | S | DEC; ICP main pain is wasted work |
| Sentence never blames the user ("This video is private" and not "You cannot download this") | Priority | S | TG-0286; Vusi 4690 |
| Row keeps its thumbnail and title, goes quiet grey with one line why, and stays in the queue without blocking the next clip | Priority | S | TG-0381; ICP several campaigns a day |
| One-tap use of the user's signed-in YouTube, with one plain line saying what it does | Later (see challenge) | N | DEC; touches the account, Engine and Planning to check |
| Duplicate check: "You already have this section" before a second download of the same range | Priority | S | ICP wasted downloads; TG-0380 (warn before a costly mistake) |
| Silent switch to a different quality or source that may not match what the user marked | Never | S | Vusi 4966; a different file than promised |

## Step 3: Disk and folder problems
| Idea | Group | Cost | Source |
|---|---|---|---|
| Plain sentence plus Change folder, the clip waits and nothing is lost | Core | S | DEC; TG-0286 |
| Free-space check before a download, warning only when clearly short (size is an estimate, say "about") | Core | M | DEC; TG-0380 (warn before the costly mistake); ICP wasted downloads |
| Sentence names the folder and the fix on Mac and Windows wording ("Finder" or "File Explorer") | Priority | S | ICP both first-class; first-run row 22 |
| A clip that finished but is zero seconds or unreadable is never shown as done, it fails with "This clip did not save properly. Try again" | Core (missing) | M | TG-0392; Vusi 4966; ICP wasted downloads |
| Windows antivirus or firewall blocking a file: one plain line "Your security program stopped this file", with how to allow it, to confirm on real Windows | Later | M | ICP Windows equal; TG-0286; not verified |
| A "Clear space" button that deletes files | Never | M | DEC (no clear-space button); deleting a user's files is a trust risk |

## Step 4: Connection problems
| Idea | Group | Cost | Source |
|---|---|---|---|
| "No connection" sentence, ranges and queue kept, automatic resume when back | Core | M | DEC; TG-0286, 0381 |
| Resume picks up where it stopped when the tool allows it, otherwise restarts that clip only (say which) | Priority | M | DEC; Vusi 4966 (do not promise what we may not hit); not verified |
| Quiet offline line that disappears by itself when back | Priority (move down from Core) | S | DEC; TG-0397; first-run row 31 |
| A retry limit with growing waits, then "Try again" by hand, so a bad connection never loops | Core (missing) | S | Vusi 4966; TG-0397 |
| App opens offline with an older tool: everything that needs no network (bank, marks, saved clips) still works, only downloads wait | Priority | M | TG-0381; Alex 48 (one dependency must not stop the rest) |
| Speed and signal meter in the footer | Never | S | ICP not technical; TG-0385 |

## Step 5: Clipr crashes or updates fail
| Idea | Group | Cost | Source |
|---|---|---|---|
| Reopen on the same video, marks and queue, one-line note and Copy details | Core | M | DEC; TG-0286 |
| The "Your work is back" note appears only when the work really was restored, otherwise it says what was lost | Core (adjust) | S | Vusi 4966; Alex 141 |
| Copy details holds the reason, app and tool versions, system name and last steps, and never the video link, file paths or user name, with the privacy line shown beside the button | Core (adjust) | S | TG-0383 (answer doubts first); ICP non-technical; CL |
| A failed app update keeps the old version running and says "Update did not install. You can keep working", retried later | Priority | M | TG-0286, 0392; Vusi 4997 |
| Update prompts only between clips, never mid-download and never in the first run | Priority | S | TG-0397, 0319; first-run row 21 |
| Help link in settings and footer (email or page) that opens with the details ready to paste, no automatic Send report | Priority | S | TG-0286 (support button); Alex 271 (own the problem); DEC (no Send report) |
| Today's failures list in one place ("Today: 2 did not finish"), reachable from the footer, never a badge or count on the main screen | Later | N | TG-0381; Vusi 4527; TG-0314 (nagging does not help) |
| Send report button that uploads anything | Never | M | DEC |

## Across all steps (things nobody mentioned)
| Idea | Group | Cost | Source |
|---|---|---|---|
| Error dictionary: one table of causes to plain sentences, one place, used by every step so wording stays the same | Core (missing) | S | Vusi 4997 (reliable means consistent); TG-0060 (consistency builds trust) |
| Language rules: no codes, no "error", no blame, say what happened, what is kept, what to do next | Core (missing) | S | TG-0392, 0286; ICP no jargon |
| Same failed-row look everywhere: grey title, one sentence, one main button (Retry or the fix), details behind a quiet link | Priority | S | TG-0385; TG-0397 |
| Keyboard route: Tab lands on the main button of the failed row, Enter retries, Esc dismisses (the app has no scrollbars, CL, so every route needs the keyboard) | Priority | S | CL; TG-0397 |
| "Everything is fine" status in settings: tools current, folder writable, free space, connection | Later | M | TG-0381; Alex 56 (a mapped-out state calms fear) |
| macOS permission prompts explained in one plain line before they appear | Priority | S | handoff row (TG-0286, 0392); not verified on Mac here |
| Failure counter or streak of failures shown to the user | Never | S | TG-0314; Vusi 4690 |
| Marketing claim "never fails" or "always works" | Never | S | Vusi 4966; School of Hard Knocks 5201 |

## Core challenge
1. **Move down.** The signed-in YouTube button (step 2) goes to Later. It is the only Core item that touches the user's account, it has no mentor support, and Engine and Planning have not checked it. Ship the sentence, the browser button and the bank offer first (Alex 141: say the limit honestly). Also move the quiet offline line to Priority; the resume matters, the line does not.
2. **Missing from Core.** (a) A clip is never called done unless the file has length and plays. A zero-second file marked done is the worst break for a user whose pain is wasted downloads. (b) A retry limit, so auto-update and auto-resume cannot loop. (c) An error dictionary and language rules, so five steps do not become five voices. (d) Copy details privacy.
3. **Adjust, not remove.** "Your work is back" must be true every time. Say less when we only got the video back and not the marks.
4. **Cannot verify here.** Whether the tool self-update works on Windows (write rights, antivirus) and Mac (signing), resume mid-clip on a section download, what signed-in YouTube risks for the account, free-space estimates before the size is known, and every real YouTube failure message. Mark each "not verified against real YouTube" on the board.
5. **Who answers when Copy details is pasted?** Decisions give no support route, and TG-0286 shows the support button is part of the repair. A Help link (Priority) closes that without a Send report button.
