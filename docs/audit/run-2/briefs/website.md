# Brief: Website — audit run 2 fixes

Owner: the Website thread that did run 1 ("Website: Audit run 1 fixes"). Findings: `docs/audit/run-2/areas/area-g.md` (steps, proof); scripts `run-2/scripts/G/`. Repo `xxxxxLiam/clipr` only. PR on clipr; merging publishes the page, so it waits for Liam's word.

Run 1: G-1..G-3, G-5..G-9 fixed; G-4 partly fixed (covered by G2-5 below).

1. **What the app really does** — G2-1 (minor): say plainly that a clip can be up to 10 minutes (the app's cap, `MAX_CLIP_SECONDS = 600`). G2-3 (minor): keep "No ads, no account" true and add one line that signing in to YouTube in your browser gets 1080p (Clipr picks it up; otherwise 360p), matching the README.
2. **Claims** — G2-2 (polish): qualify the competitor claims ("Most free downloaders show ads…").
3. **Robustness and phones** — G2-4 (polish): without JS, show all three install panels as plain sections with no dead tab buttons. G2-5 (polish): on phones, the desktop note comes before the download links, and the lockup and tabs are at least 44px targets.
4. **Weight** — G2-7 (polish): serve the 822 KB PNG as WebP/AVIF with a PNG fallback and `loading="lazy"` below the fold.
5. **Not for this brief** — G2-6 (gradient surfaces vs CLAUDE.md's flat rule): the page logs it as a site-only exception from the landing redesign; leave it unless Liam says otherwise.

Definition of done: each fixed; add a check per fix to the site test (e.g. "10 minutes" present, 1080p sign-in line present, no-JS shows all panels, tap targets ≥ 44px on 375px, hero image under 300 KB), each with a **negative control** (revert, fail, restore) noted in the PR; no GitHub Actions; reply to Planning: Full functional audit with the PR link.
