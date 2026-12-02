# Area G: public website (clipr repo, main @ c243efa)

## Scope covered
index.html (landing page), docs/ (2 PNGs), logo.svg, README.md, .github/ISSUE_TEMPLATE, links and download URLs versus release.yml + stream-trimmer package.json `build` (v14.0.0), copy versus the app (CLAUDE.md, decisions-current.md, icp.md, source for editors/diagnostics/updater), layout at 375/768/1440/2560 and 200% zoom, accessibility, meta/SEO, weight, console, no-JS.

## How I ran it
Copied the repo to /tmp, served with `python3 -m http.server`, drove with Playwright chromium (script: scripts/G/site-audit.cjs; raw result: proof/G/result.json). UA spoofing for Windows, Mac, Linux, Android, iPhone, iPad. GitHub release assets checked through `gh api repos/xxxxxLiam/clipr/releases/latest` (network allowed that, but file downloads return 401 through the proxy so file contents were not fetched). github.io page itself is blocked by the proxy (403), so the live deployed page is unverified.

## User stories
1. Windows clipper on a phone opens a Discord link. 375x812, Android UA. Pass with caveat: button says "Choose your platform" and links to the releases page, three ghost links give direct files, all three cards open. Windows ghost link on a phone would download a 231 MB .exe to the phone; no "open this on your computer" line. Screenshots are unreadable at this width. W-3, W-7.
2. Windows desktop, one click. Primary href = releases/latest/download/Clipr-Windows-x64-Setup.exe (asset exists in v14.0.0). Pass. Windows card first and open, others collapsed.
3. Mac user, Apple Silicon: downloads .dmg, steps in card, Copy button puts exact `xattr ...` line on the clipboard (verified). Pass.
4. Mac user on an Intel Mac. Fail: the only dmg is arm64; the page never says Intel is unsupported (only "Apple Silicon" in the small button caption). G-4.
5. Mac user hitting the unsigned warning, no Terminal: nested "I would rather not use Terminal" gives Open Anyway route. Pass (accurate for Sequoia; not verifiable here).
6. Windows user, browser blocks download then SmartScreen: steps Keep, Unblock, More info, Run anyway are present and ordered. Pass (not verified on real Windows). PowerShell Unblock-File line assumes the exact filename and Downloads folder (browsers rename duplicates to "(1)"). Polish, noted in G-9.
7. Linux user: card with chmod line, Copy works. Pass. No mention of FUSE; unverified.
8. Keyboard-only user: Tab order is download, others, card summaries, report, footer links; Enter opens a card, Space closes it; every stop shows a 2px outline. Pass. No skip link (page is short; fine).
9. Low-vision user at 200% zoom (720px and 188px wide): no horizontal scroll, no overlap. Pass.
10. Visitor with JavaScript off: button goes to releases/latest, all three cards open, no direct links, but works. Pass.
11. Clipper sharing the link on Discord/Slack: no Open Graph or Twitter tags, so no preview card. G-2.
12. Clipper comparing the page to the app after install: screenshots show a different UI than the shipped one, and "Cut clip"/"Add segment"/"Channel data" do not exist as drawn. G-1.
13. Someone searching "Clipr": page has a title and description but no canonical, favicon, OG. G-2.
14. User whose app crashes follows "Something went wrong": sent to a public GitHub issue and told they need a GitHub account, while the app's own flow is Send report via relay. G-6.
15. Clipper hunting for DaVinci Resolve support: page names only Final Cut, CapCut, Premiere "(coming)". G-5.

## Findings

### G-1  Both product screenshots are pre-rebuild design mockups, not the shipped app
- **Severity**: major
- **Status**: confirmed
- **Steps**: 1. Open index.html or the README on GitHub. 2. Look at docs/screenshot.png and docs/segments.png (same files used by both). 3. Compare with the shipped workspace (decisions-current.md).
- **Expected**: Screenshots of the app a visitor will get; copy and image agree (decisions: the button is "Clip", split pill with editor menu; export sentence in footer; no format/quality chip; "Channel data" is compiled out of public builds per release.yml).
- **Actual**: Both show a placeholder video frame ("[ video frame at 01:14:22 ] 1920 x 1080"), a "Channel data" top-bar button, "Cut clip" / "Cut as one file" / "Add segment" buttons, "Copy blocks"/"Symbols" in the header, and MP4/1080p chips in the footer. None match the rebuild. Alt text on both images and the README caption describe these mockups ("offers Add segment and Cut as one file"), so the alt text is now also wrong. The "Channel data" button is a feature the public build removes. The page also uses the second image as a cropped "proof" of the overlap warning.
- **Proof**: proof/G/site-screenshot-as-shipped.png, proof/G/1440x900.png
- **Suspected file**: /home/user/clipr/docs/screenshot.png, docs/segments.png; index.html:~365-380 (alt text), README.md (both img tags and caption)

### G-2  No favicon, no Open Graph/Twitter tags, no canonical, no theme-color; favicon.ico 404s
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Load the page; list `meta` and `link` elements. 2. Request /favicon.ico.
- **Expected**: A link preview with the brand mark when pasted in Discord (the story-1 and 11 route); a tab icon. logo.svg already exists in the repo.
- **Actual**: only charset, viewport, description. `<link>` count is 0, favicon.ico 404 (a console 404 on real hosting), no og:title/og:image/og:description, no canonical, no theme-color. The `<title>` "Download Clipr" is fine but does not say what the product is. Pasted links will render as a bare URL.
- **Proof**: proof/G/result.json (meta, links)
- **Suspected file**: /home/user/clipr/index.html:4-7

### G-3  Mac download is Apple Silicon only, and the page never warns Intel Mac users
- **Severity**: minor
- **Status**: confirmed (build config) / Intel behaviour unverified on hardware
- **Steps**: 1. Open the page from any Mac (UA cannot tell Intel from Apple Silicon). 2. Primary button "Download for macOS" serves Clipr-macOS-AppleSilicon.dmg.
- **Expected**: icp.md says Mac and Windows are first-class; an Intel Mac visitor should be told before downloading a 289 MB file.
- **Actual**: only the 14px caption "Apple Silicon . .dmg" under the button mentions it; the macOS card and README never say Intel Macs are unsupported or how to tell which Mac you have. package.json builds arm64 only (`mac.target arch arm64`).
- **Proof**: package.json build.mac; proof/G/result.json (detect.mac)
- **Suspected file**: /home/user/clipr/index.html (card-mac), README.md Install table

### G-4  Phone visitors get direct download links to 230-290 MB desktop installers and no "open on your computer" guidance
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Open at 375px with an Android/iPhone UA. 2. Primary button reads "Choose your platform / Pick the file for your computer below" and links to releases/latest; three ghost buttons link straight to the installers.
- **Expected**: Discord-link visitors on a phone (a likely first touch) should be able to send themselves the link; a tap should not start a 231 MB .exe download over mobile data.
- **Actual**: works, but no note and no copy-link affordance; all three platform cards are open so the phone page is 3585px tall. Also at 375px the app screenshots are downscaled so far the text is unreadable (screenshot is decorative at that size).
- **Proof**: proof/G/375x812.png
- **Suspected file**: /home/user/clipr/index.html script detect() and hero markup

### G-5  Editors claim is out of date versus the ICP and the app
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Read hero lede: "Edit it in Final Cut, CapCut or Premiere (coming)". 2. README: "Send a download into a named Final Cut library and event ... CapCut too. Premiere Pro is coming."
- **Expected**: icp.md and decisions: four editors equal (Premiere Pro, Final Cut, DaVinci Resolve, CapCut); editorOpen.ts already lists premiere and resolve; CapCut has no project import, only "open and show the file" (handoff-plan.md, decisions line 79). Final Cut is Mac-only.
- **Actual**: DaVinci Resolve is never mentioned (a quarter of the ICP). README says CapCut gets the same library/event/project handoff as Final Cut, which the app does not do; Premiere is "(coming)" while it is a menu item in the shipped app (project-file support status is plan-stage, so the wording needs a decision from Liam). Final Cut handoff is Mac-only but the README says nothing about Windows.
- **Proof**: source read (editorOpen.ts:46-60, handoff-plan.md); README.md "Editor handoff" row
- **Suspected file**: /home/user/clipr/index.html:~330; README.md "Editor handoff" row

### G-6  "Report a problem" sends users to a public GitHub issue and requires a GitHub account; the app's own route (Send report) is not mentioned
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Read "Something went wrong?" on the page and README. 2. Compare with decisions-current.md lines 70-72.
- **Expected**: Decisions: crash/Help report goes through the relay with "Send report"; "No public GitHub page fallback" (Liam, 2026-11-24). ICP: non-technical editor.
- **Actual**: page and README route to github.com/xxxxxLiam/clipr/issues/new/choose and README says "Posting needs a free GitHub account". The app's button name is "Send report" and "Copy details" (also "Copy diagnostics" in places); the page only says "Copy diagnostics". A non-GitHub user has no path from the website. The site text "safe to post in public" is a claim about redaction that I did not verify (area owner for diagnostics).
- **Proof**: grep of renderer strings (Copy details / Send report / Copy diagnostics all exist)
- **Suspected file**: /home/user/clipr/index.html "Something went wrong?" section; README.md

### G-7  "Getting 1080p" section describes UI that the rebuild moved
- **Severity**: polish
- **Status**: likely
- **Steps**: Read "the header always tells you which you are getting, and you can sign in later from the status chip."
- **Expected**: decisions/HelpDrawer: the sign-in entry is the footer pill that opens Help > Sign in for 1080p; decisions-current line 34: MP4 at 1080p or the highest the video has. The app is silent on 360p wording I could verify only by source.
- **Actual**: "header" and "status chip" in the page versus the footer pill in the app; README says the same. Also nothing on the site says there is no format/quality choice, which is correct (no overclaim), and "Clipr asks once for cookies.txt" matches the app (cookies.txt is in diagnostics/clip.ts).
- **Proof**: source read only
- **Suspected file**: /home/user/clipr/index.html "Getting 1080p" section; README.md "Getting 1080p"

### G-8  Stream-trimmer README (in-repo) is stale: "YouTube Clipper", "up to 10 minutes", MP3/320 kbps, old app path
- **Severity**: minor (for users) / polish
- **Status**: confirmed
- **Steps**: 1. Open /home/user/stream-trimmer/README.md lines 1-3, 72-77, 98.
- **Expected**: name "Clipr"; no length cap (icp.md: podcasts of an hour or more); no quality/bitrate choice (decisions line 34).
- **Actual**: says "YouTube Clipper", "up to 10 minutes", "Pick resolution ... or bitrate for audio (up to 320 kbps)", and the Mac command `xattr ... "/Applications/YouTube Clipper.app"`, which fails for an app now named Clipr.app. This matters little for end users because the repo is private ("the source can stay private", release.yml) and the public README in clipr/ is correct on name and has no 10-minute cap. It matters for contributors and for anyone who pastes the old xattr line. Public README/page use the correct `/Applications/Clipr.app`.
- **Proof**: grep output (README.md:1,3,72,77,98 in stream-trimmer)
- **Suspected file**: /home/user/stream-trimmer/README.md:1-3,72-77,98

### G-9  Copy-paste commands assume defaults (Windows filename, Downloads folder)
- **Severity**: polish
- **Status**: likely
- **Steps**: Download the .exe twice, or save elsewhere; run the PowerShell line from the "There is no Unblock tick box" disclosure.
- **Expected**: command works or the failure is explained.
- **Actual**: the line hard-codes `$env:USERPROFILE\Downloads\Clipr-Windows-x64-Setup.exe`; a renamed duplicate "(1)" fails. The page does say "Adjust the path" for folders but not for renamed files. The Copy button inside the closed nested disclosure was not exercised in the clipboard-less fallback path (my script hit a hidden element); the macOS clipboard path was verified.
- **Proof**: proof/G/result.json (clip), index.html source
- **Suspected file**: /home/user/clipr/index.html:~447

## Checked and fine (no finding)
- Download URLs: all three `releases/latest/download/<asset>` names equal package.json `artifactName` values; latest release v14.0.0 lists exactly Clipr-macOS-AppleSilicon.dmg (289 MB), Clipr-Windows-x64-Setup.exe (231 MB), Clipr-Linux-x64.AppImage (301 MB) plus blockmaps and latest*.yml. The `download` attribute is a no-op cross-origin but harmless. 302 redirects confirmed for all three.
- OS detection: Windows/Mac/Linux UAs pick the right file, order, and open card; phones and tablet UAs show a neutral button. Note iPad requesting desktop site reports Macintosh and gets the .dmg (cannot be told apart; acceptable).
- No console errors/warnings on any UA; no failed requests; no horizontal overflow at 188/375/720/768/1440/2560 px.
- Contrast: lowest measured ratio 5.75:1 (fg-dim on raised), all pass AA; colours are exactly the CLAUDE.md tokens; accent button text bg-on-accent 6.76:1. (Note decisions-current says Brand tokens moved to Ice #5FD8CA and wordmark lockup; the website still uses the old accent #FF6363 and the mark alone, same as CLAUDE.md, which is the stated source of truth until the brand brief lands; flag for Liam, not a defect.)
- Landmarks/headings: one h1, h2s per section, h3 for cards, main/footer/nav[Legal]; the mast uses role=img with label "Clipr"; images have alt text; all touch targets at least 44px; reduced-motion respected.
- Scrollbars: page sets the CLAUDE.md hidden-scrollbar CSS; scrolling by wheel/keys works; nothing is unreachable.
- Weight: index.html 45 KB, images 442 KB + 387 KB (PNG, no lazy-loading or modern formats), about 0.9 MB total; no external requests (self-contained).
- Licence/unsigned messaging: consistent between page, README and footer; "Free including paid client work" consistent with LICENSE intent; ffmpeg GPL note present.

## Unverified (needs real network/Mac/Windows)
- The deployed GitHub Pages URL (proxy blocks github.io); the actual installer files downloading and their checksums (401 via proxy).
- That the Mac Terminal line, Open Anyway route, Windows Keep/Unblock/SmartScreen sequence and Linux chmod run as described on real machines and current OS versions.
- Whether Intel Macs refuse the arm64 dmg (G-3).
- Real social-preview rendering (G-2) and clipboard fallback path on a non-secure origin.
- "Cookies, sign-in tokens and personal paths are stripped" claim (owned by the diagnostics area).
- Real YouTube behaviour (360p without sign-in): not verified against real YouTube.
