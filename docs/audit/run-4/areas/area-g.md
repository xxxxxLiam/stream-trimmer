# Area G, run 4: public website (clipr main @ 8f82400) and stream-trimmer README (HEAD 150c05f)

## Scope covered
Landing page, download/, whats-new/, privacy/, notices/, licence/, docs/ images, src/whats-new.json, tests/site.cjs; stream-trimmer README.md; download URLs vs latest release assets; run 3 findings G3-1..G3-4; streak re-checks (G-1..G-3, G-5..G-9, G2 items).

## How I ran it
Shallow clone of xxxxxLiam/clipr main (read-only, nothing committed) at /tmp/claude-0/audit/clipr4, served with python http.server. Playwright chromium at 1440 and 375, JS on and off, UA spoofing (Win, Mac, Linux, Android). api.github.com is blocked or rate-limited here, so What's new was run with the real `gh api` release list (22 releases) mocked in. `node tests/site.cjs`: "all checks passed". Scripts: run-4/scripts/G/ (site-audit4.cjs, wn4.cjs, latest-card.cjs). Main moved since run 3 (de917f4 to 8f82400, 4 website commits). Clipr PR 8 was closed unmerged, but the same change landed as PR 9 / commit 00cfe68, so it is on main. PR 11 (real app screenshots, split layouts) is still open.

## Run 3 findings
| ID | Verdict | Proof |
|---|---|---|
| G3-1 raw commit lines / empty rows in What's new | **fixed** (PR 8 closed; landed via PR 9, commit 00cfe68 on main) | v13, v12, v11, v8, v7 and older now read "Improvements and fixes" with one plain line; v10 and v9 (empty) are hidden; v14 to v19 have hand-written notes. No commit subjects anywhere (wn4.cjs output). |
| G3-2 hero screenshot predates v18 timeline | **still open, waiting for Liam's screenshot** | docs/screenshot.png/.webp last changed f2f1c4a (25 Nov 08:27), before v18 (09:53). It still shows the tools row at the bottom beside "Makes 2 clips", not the v18 card with tools on top and the export bar fixed at the bottom. PR 11 (open) may replace it. |
| G3-3 README 1080p contradiction | **still broken** | README.md:207-208 still says "1080p does not itself require a sign-in" while :91-96 says YouTube serves 360p to anyone not signed in. |
| G3-4 README release repo / Node / How it works | **still broken** | :226 "this repo's GitHub Releases" (publish target is xxxxxLiam/clipr; the README's own :11 says the app lives there); :132 "Node.js 18+" vs .nvmrc 22; :137 still "React single-page app ... local Express worker". |

## Streak re-checks (G items at streak 2)
| ID | Streak before | Verdict | Proof |
|---|---|---|---|
| G-1 hero screenshot present / weight | 2 | fixed (image loads, 82 KB webp); note G3-2 about it being stale is separate | no broken images, 6 pages x 4 modes |
| G-2, G-3, G-5..G-9 (links, URLs, copy, privacy, alt text, one h1) | 2 | fixed | all installer URLs match release assets; one h1 per page; no broken or alt-less images; no text under 12px |
| G2-1 10-minute cap | 2 (run 2 and 3) | fixed | still on index and README |
| G2-2 competitor claims | 2 | fixed | wording unchanged |
| G2-3 1080p/360p sign-in line | 2 | fixed | closing card says "Without it, clips come down at 360p" on What's new (seen) and others |
| G2-4 no-JS tabs | 2 | fixed | JS off 1440 and 375: `.tabs` display none on index |
| G2-5 phone note order / 44px | 2 | fixed | Android UA: nav pill hidden, "Download Clipr" to /download/; tabs 44 once revealed (42 before the reveal animation, known artifact) |
| G2-7 page weight | 2 | fixed | screenshot.webp 82 KB |
| G-4 phone inline installer links 16px | 0 | unchanged, Liam's call | |
All of these reach streak 3 and become skippable from run 5, except G2-6/G-4 (Liam's call).

## User stories
1. Windows clipper on desktop: nav, hero and closing buttons all go to Clipr-Windows-x64-Setup.exe. Pass.
2. Mac visitor: .dmg on all buttons, others as secondary links. Pass (not on a real Mac).
3. Linux visitor: AppImage everywhere ("Download for Linux" in hero, verified in screenshot). Pass.
4. Phone visitor, Android UA at 375: neutral "Download Clipr" to /download/, no horizontal overflow on all 6 pages. Pass.
5. JS off, 375 and 1440, six pages: render, one h1, tabs hidden. Pass.
6. Real release list: latest card v19.0.0 with three numbered highlights, "Smaller updates", earlier versions folded with three installers each; no overflow or broken image at 1440 or 375. Pass.
7. Reader of old versions: plain text only, empty versions hidden. Pass (G3-1 fixed).
8. Visitor compares hero with the app: hero screenshot is the pre-v18 layout. Open (G3-2).
9. Contributor reads README for sign-in and release steps: contradictions remain (G3-3, G3-4).
10. Link audit: installers, notices anchors, idksolutions.co.za, clipr/issues well formed; installers match assets. Pass.
11. Live API unmocked in this sandbox returns 403 (rate limit): download page and What's new keep working (installer buttons still point at releases/latest); the only console entries are the browser's own "403" resource line. Pass.

## Findings
No new site findings. The new v19 numbered sections with "Illustration of the feature, not a screenshot." captions are labelled honestly. Still open from run 3: G3-2 (polish, waiting for Liam's screenshot), G3-3 (minor), G3-4 (polish).

## Download links vs releases
Latest published release v19.0.0 (25 Nov 2026) assets: Clipr-Linux-x64.AppImage, Clipr-macOS-AppleSilicon.dmg, Clipr-Windows-x64-Setup.exe (+ blockmaps, latest*.yml). Site and README URLs (`releases/latest/download/<name>`) all match. A draft v5.0.0 (no Linux asset, no date) sits at the top of the list; the latest endpoint ignores it, and the What's new page showed no draft entry.

## Unverified (needs real network/Mac/Windows)
Live github.io deploy, real installer downloads, Discord/Slack unfurl of og.png, the live api.github.com response in a real browser (rate-limited here), Gatekeeper/SmartScreen steps, v14 to v19 claims against real YouTube.

## Passed
tests/site.cjs all checks pass; six pages x 1440/375 x JS on/off with no overflow, broken images, alt-less images, text under 12px or multiple h1; download URLs correct; G3-1 fixed.

## Lead's correction (README items)
The helper read the README on `main`. On the build under test (`rebuild/canvas` f5365db) PR #160 is in: line 208 now says 1080p needs a YouTube sign-in, the Node 18+ and "this repo's Releases" lines are gone. **G3-3 and G3-4 are fixed on rebuild/canvas** and reach main with the next release. Line 138's "local Express worker" wording is accurate (the engine is an in-process Express server), so it is not a finding.
