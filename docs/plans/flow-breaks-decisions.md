# Flow 7, when something breaks: Liam's decisions (Design thread)

## Step 1: YouTube changes and downloads stop (decided, card)
Say so plainly with Retry (the range is kept), plus Clipr updates its download tools by itself in the background and retries once, plus a Copy details button with the technical reason, shown only when the problem stays. Engine owns the auto-update; "not verified against real YouTube".

## Step 2: a video cannot be downloaded at all (decided, card)
One plain sentence saying why (private, age-restricted, members-only), link kept, Show video in browser; for age-restricted or members-only a one-tap way to use the user's signed-in YouTube (touches the account, Engine and Planning to check); and an offer to save the marked moments in the bank to try again later.

## Step 3: disk full or folder not writable (decided, card)
A plain sentence and a Change folder button (the clip waits for a place to go, nothing is lost), plus a free-space check before a download that warns first so a long clip does not fail near the end. No clear-space button.

## Step 4: no internet, or it drops mid-clip (decided, card)
A plain "No connection" sentence with ranges and the queue kept, unfinished clips resume by themselves when the connection returns (picking up where they stopped when possible), and a quiet offline line while disconnected that disappears when back.

## Step 5: Clipr crashes (decided, card)
Reopens on the same video, marks and queue, plus a one-line note "Clipr closed unexpectedly. Your work is back." with Copy details. No Send report button. Decisions for flow 7 are complete; next is the board with a helper audit.

## Correction to step 5 (Liam, in words, 2026-11-24): option C
Crash: reopen where you were, a one-line note, Copy details, AND an optional Send report button. Nothing is sent unless the user presses it. Open for Planning: where reports go, what they contain, and the privacy wording (a new surface). The helper audit was briefed with "no Send report"; adjust the board to include it.

## Send report goes to GitHub issues (Liam, in words, 2026-11-24)
Every Send report button in the app opens the issues page of Liam's GitHub repository (which repo to confirm, the app repo or the public clipr repo). That settles where reports go: nothing is uploaded by Clipr itself, the user lands on a new-issue page and posts it themselves. Open for Engine: pre-fill the issue title and body from Copy details, and keep paths and links out unless the user leaves them in.

## Automatic issues (Liam, in words, 2026-11-24)
Some users will not fill in a GitHub issue form, so Send report should be able to create the issue automatically in Liam's repo instead of only copying the report. Engineering note for Planning and Engine: creating an issue without the user's own GitHub account needs a write credential, and a token embedded in a shipped desktop app can be extracted and abused. It needs a small relay (a server or GitHub App endpoint that holds the credential, rate-limits and accepts only the report fields), or the user signs in to GitHub. Privacy: show exactly what will be sent and send only when the user presses the button.

## How Send report creates the issue (decided, card)
Automatic, with a page fallback: one press sends the report into Liam's issues through a small relay (no GitHub account needed, the write key never ships in the app), and if that fails or is blocked it opens a prefilled new-issue page instead. Nothing is sent until the user presses the button, and what will be sent is shown first. Which repo is still to confirm.
