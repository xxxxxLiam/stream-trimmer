# Area G, run 2: public website (clipr repo, main @ 11d092a, landing page redesigned)

## Scope covered
index.html (new landing page), docs/ (screenshot.png, segments.png, og.png), favicon-32.png, apple-touch-icon.png, fonts/, README.md, tests/site.cjs; links and download URLs vs stream-trimmer release.yml + package.json build (artifactName) + `gh api releases/latest` (v14.0.0); copy vs the app at 150c05f (editors, report route, 1080p, clip-length cap in clip.ts and engineConfig.ts, updater darwin rule); layout at 320/375/768/1440/2560, 200% and 400% zoom; keyboard, ARIA tabs, contrast, console, meta/OG/favicon, weight, no-JS, scroll behaviour.

## How I ran it
`python3 -m http.server 8765` over /home/user/clipr, Playwright chromium (script: scripts/G/site-audit2.cjs; raw result proof/G/result2.json; small-target probe scripts/G/small-targets.cjs). UA spoofing for Win, Mac, Linux, ChromeOS, Android, iPhone. Contrast measured from computed colours and, for the gradient hero, from screenshot pixels. Release assets through `gh api`. The deployed github.io page and real installer downloads are unreachable from here (proxy), so unverified.

## Run 1 findings
| ID | Run 1 | Run 2 | Evidence |
|---|---|---|---|
| G-1 screenshots were pre-rebuild mockups | major | **fixed** | New real captures (Clip split button, "+ section", footer "Makes 2 clips ... to Downloads/Clipr/Acme", no Channel data, no MP4/1080p chip). Alt text matches; README alt matches segments.png (1 0:18, 2 0:16, Hook Question 0:34). |
| G-2 no favicon/OG/canonical/theme-color | minor | **fixed** | result2.json meta: icon, apple-touch-icon, canonical, theme-color, og:* with absolute image 1200x630 (docs/og.png exists, 116 KB), twitter:card. Real unfurl on github.io unverified. |
| G-3 Intel Macs not warned | minor | **fixed** | Mac step 1, "Not sure which Mac you have?" tile ("Processor: Intel ... will not run"), button spec "Apple Silicon (M1 and newer)". |
| G-4 phone gets direct installers, no guidance | polish | **partly fixed** | Phone UAs get neutral "Download Clipr" -> releases page plus "Clipr is a desktop app. Open this page on your computer"; the "Installers: macOS · Windows · Linux" links still start a 231-289 MB download on tap; no copy-link affordance (G2-5). |
| G-5 editors out of date | minor | **fixed** | Page and README name Final Cut Pro, Premiere Pro, DaVinci Resolve, CapCut; README says Final Cut is Mac-only and the others open with the file shown (matches decisions). |
| G-6 report route via public GitHub issue | minor | **fixed** | Footer: "Inside Clipr, open Help -> Report a problem"; no issues/new link; README says Send report, no account. App has Help > Report a problem and Send report (HelpTop.tsx, CrashScreen.tsx). |
| G-7 "Getting 1080p" described moved UI | polish | **fixed** (section removed from page) | README now says footer pill / Sign in for 1080p. But see G2-3. |
| G-8 stream-trimmer README stale | minor | **fixed** | grep for "YouTube Clipper", "10 minutes", "320", "MP3" in stream-trimmer/README.md: no hits. |
| G-9 PowerShell line assumes exact filename | polish | **fixed** | Now `Clipr-Windows-x64-Setup*.exe` with explanation of "(1)" copies; Copy button verified to put the exact text on the clipboard for all three platforms. |

No regressions found in the old checks: download URLs all three equal package.json artifactNames and exist in v14.0.0 (Clipr-macOS-AppleSilicon.dmg 289 MB, Clipr-Windows-x64-Setup.exe 231 MB, Clipr-Linux-x64.AppImage 301 MB); OS detection correct for Win/Mac/Linux and phones.
Note: my synthetic ChromeOS UA got the Windows button (substring match). ChromeOS runs none of the installers and real ChromeOS UAs were not tested, so it is not logged as a finding.

## User stories
1. Windows clipper, desktop, one click: all three buttons (nav, hero, closing) point at the .exe, Windows tab preselected, "Also for macOS and Linux". Pass.
2. Mac M-series user: .dmg, Mac tab first, Terminal line Copy gives the exact xattr line; "Open Anyway" fallback present. Pass (not run on a real Mac).
3. Intel Mac user: told three times it will not run. Pass.
4. Phone visitor from a Discord link (375, Android/iPhone UA): neutral button, "open this page on your computer" note, nav Download pill hidden at <=560 but hero/closing buttons present, no overflow. Pass, with G2-5.
5. Windows user blocked by browser then SmartScreen: four ordered steps; PowerShell fallback inside a closed disclosure, Copy works. Pass.
6. Keyboard-only: Tab order nav, hero, tabs (roving tabindex), disclosure, footer; every stop 2px outline; ArrowRight/End on the tablist move selection and focus and swap the panel; Enter/Space opens details. Pass.
7. Low-vision at 200% and 400% zoom (188px and 360px wide): no horizontal scroll, no clipped elements. Pass.
8. JavaScript off (375): download goes to releases/latest (works), but the tab strip is dead and all three panels are shown. Pass with G2-4.
9. Visitor compares page with installed app: workspace, Clip + editor menu, "+ section", campaign folder, editors list all match. Pass.
10. Clipper with a 25-minute segment in mind reads the page: nothing says clips are capped at 10 minutes; learns it only in the app ("Clips can be up to 10 minutes"). Fail, G2-1.
11. Someone expecting 1080p: page says nothing about signing in; README does. Fail (minor), G2-3.
12. Link sharer in Discord/Slack: og tags with absolute image present. Pass (unfurl unverified).
13. Person who prefers reduced motion: ticker/animations stop, content visible. Pass.
14. Person using wheel, PageDown, End, Home on the page that has custom momentum scrolling: wheel 600 -> scrollY 600, PageDown 766, End reaches the bottom exactly, Home returns to 0, anchor "Install help" lands 24px under the top. Pass.
15. Person with a crash: footer points to Help > Report a problem inside the app; works only if the app still opens (crash screen has its own Send report). Pass.

## Findings

### G2-1  Page never tells a visitor clips are capped at 10 minutes
- **Severity**: minor
- **Status**: confirmed (code; page text checked)
- **Steps**: 1. Read hero, "Only the part you mark" ("a two-hour podcast costs you seconds") and the comparison. 2. In the app mark a range over 10 minutes: Clip is held back with "Clips can be up to 10 minutes. This one is ...".
- **Expected**: A product page for clippers should not leave out a hard limit a visitor may hit on day one (icp.md: multi-hour sources, "good enough to win views"; most clips are short but long segments are plausible). One sentence ("Clips up to 10 minutes") is enough.
- **Actual**: The cap (MAX_CLIP_SECONDS = 600 in src/renderer/src/shared/utils/clip.ts:6 and src/main/features/engine/utils/engineConfig.ts:9, enforced in requestInput.ts:46) appears nowhere on the page or README.
- **Proof**: proof/G/result2.json (page text via headings); grep of index.html and README.md for "minutes" shows no cap.
- **Suspected file**: /home/user/clipr/index.html (hero sub / "Only the part you mark"), README.md

### G2-2  "Ads before every download" and "Other downloaders take the whole video" are unqualified claims about competitors
- **Severity**: polish
- **Status**: likely
- **Steps**: Read the "Why clippers switch" comparison.
- **Expected**: Marketing claims about others should be true as written; many downloaders trim by range (yt-dlp, 4K tools) and some are ad-free.
- **Actual**: states absolutes about "the usual way". Not a fabricated testimonial; there are no testimonials, quotes, user counts or ratings anywhere on the page (the "Podcast #214", "Acme", "Honest Version" in the screenshot are obviously illustrative fixture data and are not presented as users). Needs Liam's call, not a bug.
- **Proof**: index.html text
- **Suspected file**: /home/user/clipr/index.html "Why clippers switch" block

### G2-3  1080p and sign-in expectations are gone from the page; "No account" sits alone
- **Severity**: minor
- **Status**: likely
- **Steps**: 1. Read page for "1080", "sign", "360": none (G-7 removed the section; tests/site.cjs asserts its absence). 2. README "Getting 1080p": the app says "at 360p" until signed in; Sign in for 1080p in the footer pill.
- **Expected**: decisions: 1080p (or the highest the video has) when signed in. A visitor reading "No ads, no account" and then getting 360p unsigned may think it is a defect; a short line near the install steps or the closing card would set it right.
- **Actual**: only the README explains it. Not verified against real YouTube.
- **Proof**: index.html grep; README.md:140-149
- **Suspected file**: /home/user/clipr/index.html (closing card or install section)

### G2-4  No-JS: install tab buttons are dead and all three platform panels show at once
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Load the page with JavaScript disabled at 375px.
- **Expected**: either working fallback or tabs hidden.
- **Actual**: `.tabs` renders (display:flex) with macOS marked selected, buttons do nothing, panel heights 1902/1264/550px all visible. Nothing is lost (content reachable, download button goes to releases/latest) so it is cosmetic.
- **Proof**: proof/G/nojs-375.png, result2.json (noJS)
- **Suspected file**: /home/user/clipr/index.html (tablist markup; add `.js` gate in CSS)

### G2-5  Phone: tapping an "Installers" link starts a 231-289 MB download; no copy-link/"send to my computer" aid; some targets under 44px
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Open at 375px with an Android UA. 2. Tap macOS/Windows/Linux under the button. 3. Run scripts/G/small-targets.cjs at 1440.
- **Expected**: CLAUDE.md target 44 (app rule, applied by the page elsewhere: tabs 42px, nav links 44px).
- **Actual**: the page is 5809px tall on phone and the inline links in the "Also for" line are 16px high, the header lockup link 28px, tabs 42px (the .tab rule sets min-height 44 but the measured box is 42). Inline links in a sentence are WCAG-exempt, so only the lockup and tabs are real deviations.
- **Proof**: proof/G/375x812.png, scripts/G/small-targets.cjs output
- **Suspected file**: /home/user/clipr/index.html (`.also a`, `.tab`, `.lockup-link`)

### G2-6  Large Ice and Frost gradient surfaces vs CLAUDE.md "flat surfaces, no gradients, Ice at most twice per screen"
- **Severity**: polish
- **Status**: confirmed (decision, not defect)
- **Steps**: 1. Open at 1440x900 and scroll. 2. Read the CSS comments at index.html:238 and 245 ("a logged site-only exception to the 'no gradients' rule").
- **Expected**: CLAUDE.md applies to "anywhere in the UI, in designs and in the shipped app"; the site is a marketing page and the author logged the exception.
- **Actual**: the hero (frost grain gradient), the closing card (full-width Ice gradient) and the "Two commands in one" tile are Ice/Frost fills, with glow on bars. Text on them measured fine (hero h1 11.7:1, sub 9.6:1, also-line 6.35:1, dark text on Ice 9.4-11.3:1). Flagged so Liam confirms the exception stands.
- **Proof**: proof/G/1440x900.png
- **Suspected file**: /home/user/clipr/index.html:238-255

### G2-7  Page weight: 0.98 MB on first load, mostly one 822 KB PNG
- **Severity**: polish
- **Status**: confirmed
- **Steps**: Load at 1440; sum response bodies (result2.json "loaded").
- **Expected**: n/a, comfortable; but the hero image dominates LCP on mobile.
- **Actual**: index.html 94 KB, Inter 48 KB, screenshot.png 822 KB (2880x1800), plus a GitHub API call (13.8 KB) for the version line (fails silently if blocked or rate-limited; verified by code, version shows "Version 14.0.0 · updated 23 Nov" when it works). segments.png (92 KB) is README-only. A WebP/AVIF or 1440-wide variant for phones would cut it by about 70%. At 375px the screenshot text is unreadable (decorative).
- **Proof**: proof/G/result2.json
- **Suspected file**: /home/user/clipr/docs/screenshot.png, index.html hero `<img>`

## Checked and fine (no finding)
- Console: no errors or warnings on any UA; no failed requests (only the optional api.github.com call). The version line appears as "Version 14.0.0 · updated 23 Nov".
- Placeholders/fake content: none (no lorem, no testimonials, no ratings, no "coming soon"/"(coming)"). Only quote-like text is the in-screenshot fixture data.
- Copy vs app: editors four (EditorHandoff.tsx); Clip menu; Final Cut Pro mentioned only as an option; "Lands in that campaign's folder" (campaign Folder row); Mac "can't update itself yet" matches updater.ts (canInstallInPlace false for darwin) and Windows/Linux "updates itself"; Help -> Report a problem exists; no format/quality choice claimed; Intel statement matches package.json (arm64 only).
- Downloads: all 3 direct links and the releases fallback correct against package.json artifactName and release.yml (installers go to xxxxxLiam/clipr).
- Contrast: lowest measured 5.84:1 (error red "Won't run" on raised, 13px, aria-hidden illustration); fg-dim 6.33-7.27; all token colours (CSS vars equal CLAUDE.md values). No text under 12px (min 13px). Disabled token unused.
- Scrollbar CSS present; scrolling by wheel (custom momentum glide on fine pointers only), PageDown, End, Home, anchors all work; reduced motion honoured.
- Layout 320-2560 plus 200%/400% zoom: no horizontal overflow, no overlap.
- Semantics: one h1, section h2s, tabs with aria-controls/selected and roving tabindex, nav aria-label "Page", lockup role=img label "Clipr", decorative SVGs aria-hidden, lang=en, hero img has descriptive alt, ticker aria-hidden. One heading-order wrinkle: footer column titles are h2 ("Download", "Help", "Legal"), harmless.

## Unverified (needs real network/Mac/Windows)
- Deployed GitHub Pages URL, real Discord/Slack unfurl of og.png, installer file contents and checksums.
- Mac Terminal line / Open Anyway on Sequoia, Windows Keep/Unblock/SmartScreen sequence, Linux AppImage run (FUSE), on real machines.
- Intel Mac refusal of the arm64 dmg.
- 360p vs 1080p behaviour (not verified against real YouTube).
- Real iOS Safari/Android rendering (only emulated).

## Passed
All nine run 1 findings fixed or mostly fixed; no placeholder or fake testimonial content; download links and artifact names correct; copy matches the shipped app on editors, report route and updater behaviour; accessibility and zoom solid.
