---
name: whats-new-backlog-19-3-to-19-5
description: What's new entries for 19.3, 19.4, 19.5 are not built yet; waiting on Liam's real Mac captures (26 Nov 2026)
metadata:
  type: project
  modified: 2026-11-26T07:31:38.543Z
---

As of 26 Nov 2026 the site's What's new still shows the 19.2 entry (folded through 19.2.10, eased glow live, PRs 21-25 merged). 19.3.0 to 19.3.2, 19.4.0 and 19.5.0 have shipped but have no entry. Each needs the full reference layout with real shots; Renderer's cold start shot (design/whats-new-19.3/cold-start-glow.png) is usable as a hero. Their mock-backend captures must not be published. Liam said hold for his captures and never offer a hero-only version (see [[whats-new-screenshot-source]], [[whats-new-patches-fold]]).

Notes to include: 19.3 smoother cold start glow, preview retry ("The preview did not load", Try again), pasted link selected at once, empty top field, "Opening" card in Videos, video title in preview header. Leave out channel comments/private build (owner-only), cookies check and patch-cap. 19.4: download locations (B-roll, Sound effects, branded Clipr folders), sign-in status card, trash for the selected clip, Copy as text in the bank. 19.5: multi-section bank import, Snap with tenth-second adjust, drag time label, trash per section, Select moments, duplicate imports flagged, slimmer bank cards with sort and filter, no Audio lane, tidier panel headers.

19.5.1 (patch, folds into 19.5): a requested quality like 1080p falls back to the best available instead of failing, and the error text is plain.

**Why:** the build is blocked only on screenshots.

**How to apply:** when captures arrive, build 19.5 as the top entry (19.4 and 19.3 become list rows), key the minors in src/whats-new.json, run tests/site.cjs, show a render, ask the merge card.
