# Brief: Website, audit run 1 fixes

Owner: a new thread **"Website: Audit run 1 fixes"** (Sonnet medium). Findings: `docs/audit/run-1/areas/area-g.md` (steps, proof, files). Proof: `/mnt/project-files/audit/run-1/proof/G/`. Repro script: `/mnt/project-files/audit/run-1/scripts/G/site-audit.cjs`.

Repos and files you own (no other brief touches them): `xxxxxLiam/clipr` (`index.html`, `README.md`, `docs/`, new favicon/OG assets) and `xxxxxLiam/stream-trimmer` **`README.md` only** (on its own branch, PR into `rebuild/canvas`, `[skip release]` in every commit subject). Public site changes go through a PR on `clipr`; merging to `clipr` main publishes the page, so it waits for Liam's word.

Bug IDs, root-cause groups:

1. **Out-of-date product depiction** — G-1 (major, confirmed by the re-check: `docs/screenshot.png` shows the old red-accent layout, a placeholder video frame, "Channel data" and "Cut clip"), G-5, G-7.
   - Replace both images with real captures of the rebuilt app. Capture them with the audit harness (`audit/harness/app.cjs`, fixture `audit/harness/fixtures/Workspace.json` and `PreviewJoined.json`, `fakeYT.js`) at 1440x900, deviceScaleFactor 2, once the Renderer parity threads report the workspace matches the canvas. Rewrite the alt text and README captions to describe what's in the new images.
   - Editors: Final Cut Pro, Premiere Pro, DaVinci Resolve, CapCut, chosen in the Clip menu. Final Cut gets a library/event project; the others open with the file shown in Finder/File Explorer (decisions-current.md "Handoff"). No "(coming)".
   - 1080p section: name the controls the rebuilt app really has (check the Help drawer's sign-in answer).
2. **Sharing and discovery** — G-2: favicon (mark-only, from `stream-trimmer/build` icon or `logo.svg`), `og:title/description/image`, `twitter:card`, canonical, `theme-color` from the tokens.
3. **Download guidance** — G-3 (say plainly on the Mac card that the build is for Apple Silicon Macs, M1 and newer), G-4 (on phones: "Clipr is a desktop app. Open this page on your computer", keep links), G-9 (commands that don't assume the filename or Downloads folder).
4. **Report route** — G-6: point to Help → Report a problem in the app (Send report); no public GitHub issue route (decisions-current.md "Help, tips and reports").
5. **Stale in-repo README** — G-8: stream-trimmer README says "YouTube Clipper", "up to 10 minutes", MP3/320 kbps and an old `xattr` app path. Align with the clipr README.

## Definition of done
- Every ID above fixed or, for G-1, waiting only on the parity sign-off (say so in the PR).
- `site-audit.cjs` re-run passes at 375, 768, 1440, 2560 and 200% zoom, with no console errors and no horizontal overflow.
- Test + negative control per fix: for each, add a check to a copy of `site-audit.cjs` in the clipr repo (e.g. `tests/site.cjs`: favicon 200, OG tags present, no "(coming)", no "github.com/.../issues/new", Mac card names Apple Silicon, phone UA shows the desktop note, image alt text matches the new captures). Revert the fix, watch that check fail, restore. Note each in the PR.
- No GitHub Actions added (Liam's rule: Actions only for releases).
- Reply to Planning: Full functional audit when done, with PR links.
