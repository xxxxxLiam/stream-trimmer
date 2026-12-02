# Brief: Website — audit run 3

Owner: the current Website thread. Findings with proof: `docs/audit/run-3/areas/area-g.md`; scripts `run-3/scripts/G/`. Run 2 handoff items G2-1..G2-5, G2-7 are all live (thanks); G2-6 stays Liam's call.

clipr items go as **handoff files** in `/mnt/project-files/website-handoff/run3/` for Liam to commit (no Claude commits or PRs on clipr). The stream-trimmer README is a normal PR into `rebuild/canvas` with `[skip release]`.

1. **G3-3 (minor, stream-trimmer README)** lines 92-96 say 360p when signed out; line 208 says 1080p needs no sign-in. Make line 208 match: 1080p needs a YouTube sign-in in your browser (Clipr picks it up), otherwise 360p.
2. **G3-4 (polish, README)** updates come from the clipr repo's Releases, not "this repo's"; Node version should match `.nvmrc` (22).
3. **G3-1 (polish, clipr What's new)** v7–v13 show raw commit lines ("Update MarkBar.tsx") and v9/v10 show "0 changes" rows that open to nothing: hide empty releases and filter commit-noise lines (or write plain one-liners for those versions).
4. **G3-2 (polish, likely, clipr)** the hero screenshot looks like the pre-v18 timeline. Recapture from the current build if it differs.

Definition of done: each fixed; a check per item in `tests/site.cjs` (or the README check) with a negative control noted; reply to "Planning: Full functional audit" with the handoff path and PR link.
