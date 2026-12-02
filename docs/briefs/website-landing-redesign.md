# Brief: Website, landing page redesign (option C)

Owner: **Website** thread (the current "Website: Audit run 1 fixes" takes it on, since it owns the same files). Approved design: Liam picked **option C, product in the hero**, on a card (2026-11-25). Decision log: docs/plans/decisions-current/index.md "Landing page".

## Reference files
- Full page: `/mnt/project-files/design/options/landing-option-c.png` (1440 wide, 1:1). Top-of-page close-up: `landing-options-hero.png` (right column).
- Mockup source: `design/options/landing-src/` (`opt-c.html`, `page.css`, `gen.py`). This is a drawing, not production code: lift values and structure from it, then write a clean, responsive `index.html`. Remove the dashed "Decided here" outline and tag.
- Keep the download logic in the current `index.html` (OS detection, asset names, `releases/latest/download/` links, card reordering for the detected OS).

## Layout, top to bottom (1200px framed column)
1. **Frame**: 1200px centre column, 1px `hairline` left and right borders, a hairline between sections with small `hairlineStrong` + marks where it meets the frame.
2. **Nav**, 72px: lockup (scissor mark + "Clipr" with the cut-r, the same as the app's BrandMark lockup), links "How it works" and "Install help" (anchors), and one Ice "Download" button on the right that links to the hero button's file.
3. **Hero** (panel colour, 14px radius, hairline border): H1 "Only the seconds you need" (64/600, -0.03em). Sub: "Paste a YouTube link, mark the moments, and Clipr downloads just those sections, ready for your editor. No ads, no account." One Ice button "Download for <OS>", with "Free · Apple Silicon · also for Windows and Linux" under it as text links. The app window (960px, 14px top radius, hairlineStrong border) rises out of the bottom of the panel, with a soft Ice/Frost radial glow behind it. A pin "✓ 0:42 of 2:14:33 downloads" sits beside the selected section, with the one Ice glow on the page that stands for state.
4. **Features, 3-up** with 40px icon tiles: "Only the part you mark", "Several moments, one file", "Straight to your editor" (copy as in the mockup).
5. **Why clippers switch**: before/after split. The usual way: grey full bar, 3 dim lines. With Clipr: a short Ice bar, 3 lines with Ice checks, inset Ice hairline.
6. **Hands off to**: Final Cut Pro, Premiere Pro, DaVinci Resolve, CapCut as plain text names. No third-party logos.
7. **Opening it the first time** (`#install`): macOS / Windows / Linux pill tabs (Ice = selected; opens on the detected OS) over a 3-step card. Carry over every step from the current page, including the nested "I'd rather not use Terminal" and "No Unblock tick box" disclosures. Copy buttons stay.
8. **Closing card**: "Get every campaign's clips done sooner", the free line, the same Download button, a bottom sunrise glow. Under it, a ticker strip (No ads · No account · Nothing uploaded · Free for client work · macOS and Windows). It stops under `prefers-reduced-motion`, and it is decoration only (`aria-hidden`), since the same facts appear in the copy.
9. **Footer**: lockup; Releases, Licence, Third-party notices; "Report a problem: Help → Report a problem in Clipr"; licence line with ffmpeg GPL v3.

## Tokens (Clean Cut, nothing else)
bg #0A0D0F, panel #121619, raised #181D21, hover #232A2F, fg #F2F5F6, fg-dim #94A0A5, disabled #8B979C, Ice #5FD8CA, Frost #B8E4EA, error #FF6363, hairline rgba(255,255,255,.08), hairlineStrong .14. Radii 14/8/5. Spacing on 4/8/12/16/24/32/48 (section padding 96 = 2×48). Inter (self-host the woff2 in the repo; no Google Fonts call). Flat; glow only in Ice/Frost and only on the hero/closing sunrise and the selected-section pin. No visible scrollbars, but all content stays keyboard-reachable.

## Images
- Hero window: a real capture of the **rebuild/canvas** app from the audit harness (`audit/harness/`, fixture `Workspace.json`) at 1440x900, deviceScaleFactor 2, with a **real video frame** in the preview (fixture thumbnail). The mockup used the canvas render. The R1-final app capture showed a grey block over the video and Export panel, so don't ship that frame; check with Renderer: Foundation and parity if it reproduces.
- Pin position and the section glow must line up with the selection in whichever capture ships.

## Responsive
At ≤1040px the frame goes full width with 24px gutters and the hero window scales down. At ≤560px: 16px gutters, H1 40px, 3-up and split stack, install steps stack, the ticker keeps scrolling, no horizontal overflow. On phones, show "Clipr is a desktop app. Open this page on your computer." (G-4) in place of the button, and keep the links.

## Carry over from the audit brief (docs/audit/run-1/briefs/website.md)
G-1 new captures, G-2 favicon/OG/twitter/canonical/theme-color (theme-color #0A0D0F, OG image = hero crop), G-3 Apple Silicon (M1 and newer) said plainly, G-4 phone note, G-5 four editors with no "(coming)", G-6 report route via Help (no public issue link), G-7 resolved by removing the 1080p section (the app's sign-in flow and Help cover it), G-8 README, G-9 filename-agnostic commands.

## Done when
- Page matches landing-option-c.png at 1440 (side-by-side check, your own, not for Liam), and `tests/site.cjs` passes at 375, 768, 1440, 2560 and 200% zoom with no console errors or horizontal overflow, plus the audit checks, each with a negative control.
- PR on `xxxxxLiam/clipr`. Merging publishes the page, so it waits for Liam's word. No GitHub Actions added.

## Revision 2 (Liam, 25 Nov, 06:45–06:51): this wins over the sections above
Reference is now **design/options/landing-final.png** (source landing-src/final.py, final.css). Changes:
- Hero is full-bleed inside the column (no gap above, beside or below it), the app window sits fully inside it with 64px under it, and the background is the **Frost grain gradient** (C2, Liam's pick). That gradient is a logged site-only exception to the Foundation "no gradients" rule. Text stays on the dark top part, at 5:1 or better.
- The line under the button reads only "Also for Windows and Linux". The Apple Silicon (M1 or newer) note moves to macOS step 1.
- Audit fixes (doc "Clipr landing page audit"): weights 400/500 only, sentence-case labels, titles at -0.01em and 1.2 line height, site scale 56/32/20/15/13, 8px tabs, every target 44px, Bootstrap Icons 16px (intersect, scissors, box-arrow-up-right, check2), no text opacity. Ice only on the pin, the Clipr bars and the cut-r: the Download buttons are dark on the gradient, the nav Download is a hairline button, and the selected tab uses hover fill + fg border.
- Subheadline opens with the pain: "Stop downloading two-hour videos for forty seconds. Paste a link, mark the moments, and Clipr downloads just those." (pending Liam's answer in the audit doc)
- Features: "Several moments, one file" comes first. The Clipr bar shows two short sections joined.
- Install heading: "Safe to open, it just asks once", with "Version <latest> · updated <date>" beside the tabs, filled from the latest release.
- Closing CTA: full-bleed Frost grain card, app icon tile, a 56px headline, the dark Download button, and the ticker inside the bottom of the card, faded at the edges.
- Footer, like the reference: lockup + "Only the seconds you need.", Download / Help / Legal columns (44px links), then a bottom bar "© 2026 Clipr · Version <latest>" and "Proudly developed by IDK Solutions".
- Phone layout drawn: design/options/landing-final-phone.png (375; columns stack, nav links and Download buttons hide, a "desktop app" note replaces the button, the footer drops to 2 columns). Tablet (768) follows the desktop layout with 24px gutters. Later: a live timeline demo.
