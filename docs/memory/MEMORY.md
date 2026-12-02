This project's persistent memory (MEMORY.md). Clipr = Electron/React/TS desktop YouTube-clip downloader for clipping agencies. Liam = clipper at an agency.

## Linked notes
- [github-actions-policy](github-actions-policy.md): Actions only for releases; no PR/push workflows; checks run locally.
- [release-version-bump](release-version-bump.md): bump from subjects since last Release commit (stale v3 tag bug fixed).
- [clipr-user-profile](clipr-user-profile.md); confirmed ICP /mnt/project-files/plans/icp.md (built-in editor back-burner, only after downloading proven).
- [canvas-one-board-per-state](canvas-one-board-per-state.md); [audit-cycle](audit-cycle.md) PAUSED — don't post the card until Liam asks.
- Plans: action-plan.md, download-locations-plan.md, code-protection-plan.md, bank-import-format.md, mac-test-list.md (Mac-only checks: real YouTube, FCP, packaged app). Decisions single source: plans/decisions-current.md; log workspace-decisions.md; audit approved-audit.md. Design procedure plans/design-procedure.md (read before every design). Design handoff handoffs/design-overhaul-canvas.md.
- [storage-efficiency-plan](storage-efficiency-plan.md): 29 Nov storage audit; item 2 decided: leftovers deleted after 1 day.
- [pot-token-provider-v20](pot-token-provider-v20.md): PO-token feature architecture + open DMCA risk. [github-merge-verify-after](github-merge-verify-after.md): verify a merge's actual content before telling anyone it's safe to build. [download-queue-deferred](download-queue-deferred.md): why the one-at-a-time download queue didn't ship in v20.0.0. [mac-packaging-cache-bin-fix](mac-packaging-cache-bin-fix.md): v20.0.0 Mac install errors (bgutil .git clone + dangling .bin shims shipped), merged. [campaign-scoped-name-clash](campaign-scoped-name-clash.md): name-clash + Village Chase overlap fixed (PR #321); bank ids (B01...) per-video not global; Liam kept the two-word rule as is. [captions-to-final-cut](captions-to-final-cut.md): new feature, splitCaptions landed (PR #324), style extraction + fcpxml emission next. [storage-efficiency-engine-items](storage-efficiency-engine-items.md): Engine's 5 queued storage items, not started yet.

## v20.0.0 — PRE-RELEASE LIVE (26 Nov 14:03 UTC), Liam testing
https://github.com/xxxxxLiam/clipr/releases/tag/v20.0.0 — NOT latest (19.6.1 still latest/auto-update). Anyone with link can download. To go public: mark latest (Liam clicks "Set as latest" or Release re-runs workflow) — only on Liam's word. Contents: PO-token provider (bgutil 2.0.2 subprocess, vendored on all 3 OS) + mweb client + sign-in prompt/retry fixes #285–#288. Unverified: works on real Mac/YouTube, Gatekeeper on unsigned Mac.
- NEXT: Liam tests; download queue (one at a time, extra clips wait in line, no reason shown) → next release (conflicts with a parallel-download test). Sign-in check + browser cookie reading → Engine after v20. What's new v20 showcase entry (Website) waits on 5 Mac screenshots (items 21–25 in website-handoff/whats-new-shots-needed.md); don't publish until Liam says.
- LICENCE DECIDED (Liam): bgutil (GPL-3.0) as SEPARATE subprocess over loopback; bgutil source + licence published in public clipr repo (clipr#26) + Notices. Clipr source private; selling/white-label fine. Own MIT BgUtils provider = fallback only. Hidden Electron window minting = rejected.
- Monthly upkeep command (labelled MONTHLY MAINTENANCE in package.json, scripts grouped by purpose #294): POT_PROVIDER_LICENSE_ACK=1 npm run tools:refresh-pot.
- ToS ≠ illegal (Liam). No sign-in = no account risk; ~10 downloads/day is far below throttling. Liam prefers the straight answer first, not caveats.

## Download quality / sign-in background
- "360p only" has THREE causes: (a) missing GVS PO token; (b) SABR-only client → mweb; (c) no JS runtime. Format 18 = 360p fallback. yt-dlp -v -F tells which.
- Sign-in = edge case (age-restricted/members/private). In-app login window = NO. --cookies-from-browser: Firefox any OS + Chromium mac only. Stale-cookie workaround: private Firefox window export.
- Liam uses Dia browser for second opinions; coordinator drafts self-contained prompts (markdown output).

## Shipped: v19.6.1 (26 Nov) — LIVE (latest)
https://github.com/xxxxxLiam/clipr/releases/tag/v19.6.1 — #282 folder "drive not connected" REAL fix.

## Shipped: v19.6.0 (26 Nov) — LIVE
https://github.com/xxxxxLiam/clipr/releases/tag/v19.6.0. First HARDENED public build. Includes min-version gate (inactive until Liam's Cloudflare steps), Add to Final Cut from History, campaign-switch dialog, hold-to-delete moments, Undo/Redo, Home/Back pill, B-roll save-to-location, Part-1 location export.
- OPEN MANUAL STEPS FOR LIAM: (1) paste rebuilt relay/dist/worker.js into Cloudflare dashboard; (2) set MIN_VERSION when ready (typo locks everyone out; fails open); (3) delete old public installers via gh command on his Mac; (4) contributor-strip command (after releases settle).
- STILL TO DO: What's new 19.3–20.0 entries need Liam's real Mac screenshots (website-handoff/whats-new-shots-needed.md). After each release Renderer merges main back into canvas. NOT built yet: failed-link board 03.1.5, frames-when-zoomed timeline view.
- Add to Final Cut: library picked FRESH every time; one "Assets" event, keyword collection per location; import by reference; per-library dedupe; History rows only; Mac-only.
- Campaign-switch: DIALOG, warns once. Hold-to-delete: MOMENTS only (3s). Save/Reset layout REMOVED.

## Prior shipped (26 Nov): 19.3.0→19.5.1
19.3.x cold-start glow, preview retry, new-link UI; 19.4.0 download locations + sign-in status card + clip trash; 19.5.0 Audio lane removed + multi-section bank import + Snap + Select mode + slim bank cards + panel header rule; 19.5.1 quality no longer hard-fails.
- Multi-section bank import: same video + same name = one clip, sections in row order; same name different video flagged.
- Timeline = Transcript/Source/Clips. Selection removed ONLY by clip trash, section trash, or after Clip.
- Panel header: + only where it adds; ⋯ = general actions. Top-right Panels icon HIDDEN.

## Code protection / white-label — DONE in 19.6.0
- Fuses + asar integrity, private source maps, obfuscator. Dev readable via CLIPR_DEV_BUILD=1.
- White-label pricing (UNRESEARCHED): ~$30-50/editor/mo + setup; one-off $10-25k, up to $40-100k+ exclusive.

## Final Cut handoff
- FCPXML targets library; no auto-open in timeline. FCP priority. Editor layouts per campaign (approved A). Look = uploaded file.

## ALWAYS match Liam's specs (Liam, 25 Nov, "Always")
- Every build/page/release matches Liam's spec; side-by-side check before done.
- CLAUDE.md wins (error never a fill — red text #FF6363). Bootstrap Icons. Don't crowd with text. Don't overcomplicate.
- ALWAYS show drawn design before approval; never re-ask approved components. Board titles state status. "Design: Overhaul canvas 2" HIT image cap (next → "Design: Overhaul canvas 3" with handoff). Canvas publish safety block cleared only by Liam's typed line in design thread.

## Brand
- Logo APPROVED: scissor-blades C, pivot hole, upper Frost, lower Ice, flat. Lockup C: mark + "Clipr" Inter 500.
- Frost slate, Ice #5FD8CA, Frost #B8E4EA playhead, error #FF6363. Glow = state only; flat.
- Inter; spacing 4/8/12/16/24/32/48; radii 14/8/5; 44px controls; root 13px.

## Workspace model (Liam, 24 Nov)
ONE video open at a time. Left = source videos. Right = bank; History = exported clips. Settings + Help right sidebars. Editors: Premiere (Coming soon), Final Cut, DaVinci, CapCut.

## Rebuild / shipping
- "Renderer: Foundation and parity" = integrator (rebuild/canvas). Release only when all in-flight work merged; Website What's new after.
- Crash relay: https://clipr-relay.liam-0d1.workers.dev.
- Liam can't use Remote Control; real YouTube + FCP untestable from cloud. GitHub release edits blocked from cloud (403). Clones: "/Users/liam/Desktop/In House/clipr" and ".../stream-trimmer".
- Private owner build: cd source && git pull origin rebuild/canvas && npm ci && npm run build:mine.
- Mac Apple-Silicon only, unsigned. Min window 1160x760. Patch never reaches 10.

## Website (public clipr repo)
- Footer "Proudly developed by IDK Solutions" → https://idksolutions.co.za. Pages: Download, What's new, Licence, Notices, Privacy.
- What's new follows design/whats-new-reference.png (major releases get a showcase entry); render before merging. Every release updates What's New.
- Liam MAY push to clipr only with contributor-strip command after. One file + one command handoffs.

## Threads, models, rules
- Naming "Owner: task"; successor " 2". New asks go to existing owning thread.
- Owners: Planning, Renderer (integrator), Engine ("Transcript, names, dubs, handoff" = download/PO tokens/FCP/transcript; "Updates and sign-in"), Release, Website, Design (canvas only), Code, Support.
- Models: default sonnet-5-5; Planning opus-5-5 medium; builds Sonnet medium; small fixes Sonnet low.
- Every question = ask_decision card. Irreversible/outward steps wait for Liam's explicit word.
- PR per change; [skip release]; never force-push main; npm run check on pushed tree; no Actions on PRs/pushes.
