# Audit run 2: website changes (copy these into your clipr clone)

Copy, keeping the paths:
- `run2/index.html` -> `index.html`
- `run2/tests/site.cjs` -> `tests/site.cjs`
- `run2/docs/screenshot.webp` -> `docs/screenshot.webp` (new file; keep docs/screenshot.png as the fallback)
- `README.md` (this folder, updated again with the 10-minute line) -> `README.md`

Then `node tests/site.cjs` should print "all checks passed". Commit message suggestion: "Website: audit run 2 fixes". No co-author lines.

What changed:
- G2-1: "Clips run up to 10 minutes each." under "Only the part you mark" (and in the README).
- G2-3: closing card line "Sign in to YouTube once for 1080p. Without it, clips come down at 360p."
- G2-2: "Many downloaders take the whole video"; "Many downloaders" label; "Ads on many free sites".
- G2-4: install tab buttons are hidden when JavaScript is off (all three panels still show).
- G2-5: on phones the desktop note comes before the installer links; the logo link is 44px; tabs measure 44px (they were being measured at 42 only while animating).
- G2-7: hero image is now a 74 KB WebP with the PNG kept as fallback (was 822 KB).
- G2-6 left alone (gradient exception, Liam's call).

Each fix has a check in tests/site.cjs and each was shown failing with the fix reverted.
