# Handoff: Design: Logo (from the Design thread, 2026-11-23)

You own the Clipr logo mark, inside the Claude Design canvas only. Never touch repos. Implied code changes go to Planning via the coordinator.

## Canvas
- Artifact: https://claude.ai/artifact/VuuUUNgtz1jLCnsi641XWY ("Clipr — Desktop App", type Design). Read canvas.json fresh with the Artifact tool before any layout change (the other Design thread also edits it). Publish with `root`, one `file_path`, and a `files` map. Do not verify the published canvas unless asked; render locally with Playwright (deviceScaleFactor 2) while designing.
- Your board: project/FoundationLogo.dc.html (Foundation page, board 4 of 4, x 4560, 1440x1230). It holds round 1 (four redraws, all rejected) and the current mark for reference. Replace its content with the chosen direction as it develops. Add a row to project/ChangelogPage.dc.html when you publish.
- Once Liam picks a mark, apply it to the canvas where the logo appears: CoverPage.dc.html, FoundationComponents.dc.html ("logo alone") and the Foundation boards. Old boards on the Unsorted page keep the old mark.

## Brand and tokens (approved)
Clean Cut brand, Ice + Frost: bg #0A0D0F, panel #121619, raised #181D21, hover #232A2F, fg #F2F5F6, fg-dim #94A0A5, brand Ice #5FD8CA, Frost #B8E4EA, error #FF6363 (never for the logo). Radii 14/8/5, 44px targets, Inter, no gradients, no emoji. The mark stands alone: no wordmark beside it (CLAUDE.md in the app repo).
Promise: "Only the seconds you need." ICP: solo freelance video editor, not technical. See docs/plans/icp.md.

## What Liam said about the logo
- Likes: it looks like a play button being clipped. Wants it more professional and premium.
- References he sent (uploads): (1) an unused mark of overlapping rounded planes with the play triangle in negative space (his is gradient, ours must be flat); (2) "Cuttr", a solid rounded square with a C-notch and a play triangle cut in; (3) "vesro", a V of two planes with a slit.
- Read: a heavy solid shape, the play triangle as empty space, one precise cut, works in one flat colour.
- Round 1 failed because it drew thin triangles and dropped the references. Of those, "Cut" looked best, but he still disliked all four. Playhead gap: "doesn't need to be a playhead".
- He asked for other visual ideas, not only play buttons. Round 2 sketches: /mnt/project-files/design/logo/logo-ideas-round2.png (in/out brackets, peeled corner, sliced tile, frame corners, two takes). My read: brackets are the only idea tied to the product (I and O keys) but can read as screen capture; peeled corner can read as a file icon; sliced tile damages the triangle; frame corners read as screenshot; two takes is weak.
- A choice card in the Design thread asks which idea to develop. Its answer arrives there and will be forwarded to you.

## Rules for you
- Ask Liam with one choice card per decision (2 to 4 options, one recommended). Liam works one step at a time and wants cards, not finished boards to read. Short messages.
- Check every option at 16, 24, 32, 48px, in one colour on dark and on light, and as an app tile (radius 14 at 56px). Draw on a 64 grid with stated radius and cut width. Check distinctiveness against his references: do not copy Cuttr.
- Geometry helpers (rounded polygon, half-plane cuts, symbols) are in /mnt/project-files/design/logo/src/ (geo.py, t2.py, board.py). The current mark's path is in current-mark-path.txt (viewBox 0 0 542 660, transform translate(0,660) scale(0.1,-0.1)).
- Memory: brand is saved in team memory as brand-clean-cut-ice-frost.
