---
name: storage-efficiency-engine-items
description: Liam's storage-efficiency ask (29 Nov) — Engine's 5 queued items, all done.
metadata:
  type: project
  modified: 2026-11-29T11:27:27.317Z
---

Liam asked for less disk use with zero lost capability. Full plan:
`/mnt/project-files/plans/storage-efficiency-plan.md`. **All 5 of Engine's items are done** (one
PR each, none changes anything Liam sees, negative control + `npm run check` on each). Item 6
(orphan `markerMemory`/`videoActivity` pruning + corrupt-backup cap) is Renderer's own, not mine.

1. PR #330 — dropped the 77MB `ffmpeg-static` npm copy from packaging (moved to devDependencies,
   made `binaries.ts`'s require of it lazy — it was an unconditional top-level require that would
   otherwise crash start-up once the package wasn't shipped).
2. PR #340 (merged into rebuild/canvas) — leftover `ytclip-`/`ytchan-` sweep lowered to 1 day (was a week), no cap, now also
   hourly while open (`features/engine/index.ts`), not just at launch. Removed
   `modules/maintenance/staleClips.ts`, a duplicate 7-day sweep of the same folders with no
   in-use protection, leftover from before `resumeCache.ts`'s `sweepStaleCache()` existed.
   **Gotcha for later work near this boundary:** wiring this from a NEW main-process module that
   statically imports `resumeCache.ts` leaks the engine's `EXPORT_PREFIX` ("ytchan-") literal into
   the PUBLIC main bundle — main and the engine build as two separate bundles specifically so the
   public one never carries exporter code (`exportBundle.test.ts` catches this). Keep
   engine-only logic inside `features/engine/`, never imported statically from `src/main/index.ts`.
3. PR #337 — pruned `youtubei.js/bundle` + `.map`/`.d.ts`/`.md` from the vendored
   `resources/pot-provider` at vendor time (~22MB). `canvas` left in (item 3b, needs a real Mac
   check — added to `mac-test-list.md`).
4. PR #338 — clears Chromium's HTTP/code cache at launch (`rendererCache.ts`), since the UI's
   origin changes port every launch and the old cache is never reused.
5. PR #339 — `settings.json` written compact, writes coalesced to ≤1 per 300ms (force-flushed on
   quit and on the rare "start fresh" choice), `settings.json.corrupt-*` capped at the newest 3.

Renderer shipped their own half as PR #323 (merged into `rebuild/canvas` at `fb09747`).

Tip for anyone touching `binaries.ts` again: a top-level `require`/`import` of an optional native
dependency marked `external` in `build-server.cjs`'s esbuild config runs unconditionally when the
compiled engine bundle loads — not lazy just because the code path USING its value is
conditional. Wrap it in try/catch (see `devFfmpegFallback`).
