# Area G, run 3: public website (clipr main @ de917f4) and stream-trimmer README (aaa7abc)

## Scope covered
Landing page index.html plus the five new inner pages (download/, whats-new/, privacy/, notices/, licence/), src/whats-new.json, scripts/build-pages.py, tests/site.cjs, docs/ images, README.md of clipr; stream-trimmer README.md; download URLs vs latest releases and package.json artifactName; G2 handoff items vs what Liam committed.

## How I ran it
Cloned clipr main (depth 50, read-only, nothing committed) to /tmp/claude-0/audit/clipr3, served with python http.server, Playwright chromium at 1440 and 375, JS on and off, UA spoofing (Win, Mac, Linux, Android). The GitHub API is blocked here, so I mocked api.github.com with the real `gh api` release JSON, and also with 403, abort, bad JSON and empty list. `node tests/site.cjs` run: "all checks passed". Scripts: run-3/scripts/G/ (site-audit3.cjs, tab-height.cjs, releases-mock.cjs, api-fail.cjs). Real installers, github.io deploy and live unfurls are unreachable (unverified).

## Run 2 findings (G2 handoff vs main)
Liam committed the whole run2 handoff, in a later, redesigned form (index.html and tests/site.cjs differ from the handoff files because of later redesign; docs/screenshot.webp present at 82 KB).
| ID | Run 2 | Run 3 | Proof |
|---|---|---|---|
| G2-1 10-minute cap | minor | **fixed** | index.html:395 and README.md:42 "Clips run up to 10 minutes each." |
| G2-2 competitor claims | polish | **fixed** | "Many downloaders take the whole video", label "Many downloaders", "Ads on many free sites" (index.html:401-407) |
| G2-3 1080p/360p sign-in | minor | **fixed** | closing card line "Sign in to YouTube once for 1080p. Without it, clips come down at 360p." on every page; privacy page explains too |
| G2-4 no-JS tabs | polish | **fixed** | JS off, 1440 and 375: `.tabs` display none, panels all show (result3.json tabsVisible none) |
| G2-5 phone note order, 44px targets | polish | **fixed** | Android UA: "Clipr is a desktop app..." precedes "Installers: macOS - Windows - Linux"; lockup link and tabs 44 (tab-height.cjs: 44 once scrolled into view; 42.2 only before the reveal animation, which is the old measurement artifact). Inline "Installers" links stay 16px (WCAG-exempt) and still start a 230+ MB download on tap. |
| G2-6 gradient exception | polish | **unchanged (Liam's call)** | not re-judged |
| G2-7 page weight | polish | **fixed** | screenshot.webp 82 KB; PNG kept as fallback |

## Run 1 leftovers
G-4 (phone installers links) partly fixed in run 2: still the same, see above (polish, left). Others were fixed; the download URL check re-run (below) is clean.

## User stories
1. Windows clipper, desktop: nav, hero, closing buttons all point at Clipr-Windows-x64-Setup.exe. Pass.
2. Mac visitor: .dmg on all buttons; Intel warning text present. Pass (not on a real Mac).
3. Linux visitor: AppImage on all buttons. Pass.
4. Phone visitor from a link, 375 Android UA: neutral "Download Clipr" to /download/, nav pill hidden, no horizontal overflow on any of 6 pages. Pass.
5. JS off at 375 and 1440, all six pages: pages render, one h1, tabs hidden, the download page and What's new say "Turn on JavaScript...", installer buttons still go to releases/latest. Pass.
6. GitHub API rate-limited (403), offline, bad JSON, empty list: What's new says "The version list could not load..." or "No versions to list yet", download page keeps working, no console errors. Pass.
7. Real release list mocked in: version line "Version 18.0.0 · updated 25 Nov", latest card with three numbered highlights, earlier versions as folded rows, each with three installers. Pass, but see G3-1.
8. Reader checks 10-minute cap and 1080p expectations: both on the page now. Pass.
9. Privacy reader: privacy page matches app behaviour I can see (Send report only on press, cookies.txt stays local, only api.github.com contacted by the site; no failed or third-party requests). Pass.
10. Visitor compares hero screenshot with v18 app: screenshot shows tools row at the bottom beside "Makes 2 clips"; v18 notes describe a timeline card with tools on top and the export bar fixed at the bottom. See G3-2.
11. Stream-trimmer README reader building from source or releasing: finds contradictions. See G3-3, G3-4.
12. Link audit: all external links on the 6 pages (3 installers, yt-dlp, deno, electron, ffmpeg, inter, OFL, GPL, idksolutions.co.za, clipr/issues) are well formed; installers checked against assets (below).

## Download links vs releases
Latest clipr release v18.0.0 assets: Clipr-macOS-AppleSilicon.dmg, Clipr-Windows-x64-Setup.exe, Clipr-Linux-x64.AppImage (+ blockmaps, latest*.yml). All three site/README URLs (`releases/latest/download/<name>`) match these and package.json artifactName (mac line 128, win 143, linux 156). The old stream-trimmer repo's latest release (v3.3.0, Oct 2026) still carries `YouTube-Clipper-*` names, but nothing links there. A draft "v5.0.0" with no date sits at the top of the clipr release list; the latest endpoint correctly skips it (it is a draft, so not public).

## Findings

### G3-1  What's new shows raw developer commit lines and empty rows for old versions
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Open /whats-new/ (API mocked with real releases, scripts/G/releases-mock.cjs or wn view). 2. Open "Earlier versions" and expand v13 to v7.
- **Expected**: plain clipper-facing notes (the page's own test: "no developer words").
- **Actual**: v13 to v7 list commit subjects ("Add CampaignTabScope for managing tab campaigns", "Update MarkBar.tsx", "Implement playback control with event listener"); v10 and v9 say "0 changes" and open to nothing. Only v14 to v18 have hand-written notes.
- **Proof**: reproduced in session via scripts/G/releases-mock.cjs against the real release JSON
- **Suspected file**: src/whats-new.json (add entries for 7 to 13) or the fallback in whats-new/index.html (hide versions with no notes)

### G3-2  Hero screenshot predates the v18 timeline layout
- **Severity**: polish
- **Status**: likely
- **Steps**: 1. View docs/screenshot.png (2880x1800). 2. Compare with the v18 notes ("tools row on top and the export bar fixed at the bottom").
- **Expected**: landing page screenshot matches the shipped app (run 2 G-1).
- **Actual**: tools row sits at the bottom with "Makes 2 clips" and the Clip button above the timeline; likely the pre-v18 layout. Not compared against a running v18 here (area B/F own the app).
- **Proof**: docs/screenshot.png in clipr main
- **Suspected file**: docs/screenshot.png, docs/screenshot.webp, docs/og.png

### G3-3  stream-trimmer README contradicts itself on 1080p and sign-in
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Read README.md lines 92-96 ("YouTube serves 360p to anyone who is not signed in...") and line 208 ("Note that 1080p does not itself require a sign-in...").
- **Expected**: one consistent statement matching the app and the site ("Without it, clips come down at 360p"; the footer shows "at 360p", HistoryTab keys off it).
- **Actual**: line 208 says the opposite and ties cookies to age-restricted/members-only content.
- **Proof**: grep of /home/user/audit-wt/area3-A/README.md at aaa7abc
- **Suspected file**: README.md:208

### G3-4  stream-trimmer README: wrong release repo and Node version
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. README.md:227 says the app reads updates from "this repo's GitHub Releases". 2. Compare with package.json build.publish (owner xxxxxLiam, repo clipr) and release.yml (GH_REPO xxxxxLiam/clipr). 3. README:133 says Node 18+; .nvmrc is 22.
- **Expected**: release section names the public clipr repo (the README's own intro says so); Node version matches .nvmrc.
- **Actual**: stale wording. The "How it works" paragraph (README:138) still describes a "React single-page app ... local Express worker", worth a re-read against the engine-in-main-process note in CLAUDE.md.
- **Proof**: file reads above
- **Suspected file**: README.md:133, 138, 227

## Unverified (needs real network/Mac/Windows)
- Live github.io deploy, real installer downloads and checksums, Discord/Slack unfurl of og.png.
- Real api.github.com response shape beyond the mocked copy of `gh api` output (the live fetch from a browser).
- Gatekeeper/SmartScreen steps, Mac Terminal line, Intel refusal, AppImage run on a real machine.
- Accuracy of v14 to v18 What's new claims against real YouTube behaviour (spot-checked that Start fresh, Copy list, Final Cut timeline kinds exist in the aaa7abc source).

## Passed
tests/site.cjs all checks pass; no console errors, no failed requests, no overflow at 375 or 1440 on all six pages with JS on and off; one h1 per page; no images missing alt; no text under 12px; API failure states are plain sentences; download URLs correct; G2-1 to G2-5, G2-7 fixed.
