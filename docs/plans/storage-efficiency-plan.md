# Storage efficiency plan (Planning, 29 Nov)

Goal (Liam): use less disk for everything Clipr keeps, with zero loss of capability. Downloaded clips are out of scope; leftovers are in.

How this was checked: read every disk write in stream-trimmer `main` (v20.0.6, 3f1bba7); unpacked the real released Linux build (Clipr-Linux-x64.AppImage 20.0.6) and measured it; launched it 3 times under xvfb with an empty data folder and measured what grew. Mac and Windows sizes are estimates from the same layout. Not verified against real YouTube.

## What Clipr writes, ranked by savings

| # | What | Where | Size today | Saving | Liam notices? |
|---|---|---|---|---|---|
| 1 | Second copy of ffmpeg from the `ffmpeg-static` npm package, never used in a packaged app (`resources/bin/ffmpeg` wins) | `app.asar.unpacked/node_modules/ffmpeg-static` | 77 MB (Linux, measured); ~45–75 MB Mac/Win | all of it | No |
| 2 | Unfinished-download leftovers: `.part` files and, after a 403, the WHOLE source video, kept 7 days for resume. Keyed by video+quality+ranges, so changing the in/out after a failure starts a new folder and the old one sits for a week. Swept only at launch. | OS temp, `ytclip-*` | 0 to several GB (a multi-hour source at 1080p is GBs) | Most of it | Only if he retries an old failed clip after it is cleared (card) |
| 3 | Files in the PO-token helper that Node never loads: `youtubei.js/bundle` (browser/worker builds, 13 MB) plus `.map`, `.d.ts`, `.md` (10.5 MB) | `resources/pot-provider/node_modules` (95 MB) | ~22 MB | ~22 MB | No |
| 3b | `canvas` (24 MB native), an optional peer of jsdom; bgutil's own code never requires it | same | 24 MB | 24 MB, only if a Mac token test passes without it | No, if the test passes |
| 4 | Chromium keeps a fresh copy of the app's own screens on every launch, because the app's address uses a new port each time | userData `Cache`, `Code Cache` | +0.9 MB per launch (measured: 3 launches = 3 copies, 2.8 MB); grows to Chromium's cap, likely 100+ MB after months | nearly all | No (thumbnails re-load from YouTube once) |
| 5 | `settings.json` (bank, history, everything) written pretty-printed, plus a full `.bak` copy, on EVERY change (a marker trim rewrites the whole bank twice and fsyncs) | userData | 2,000 moments + 200 history ≈ 845 KB, ×2 = 1.7 MB | 47% of the file (measured) and far fewer disk writes | No |
| 6 | Per-video records that never shrink: `markerMemory`, `videoActivity`, `assetsLibraryAdded`, `editorSetupSeen`; `settings.json.corrupt-*` copies kept forever | userData | KBs a year | small | No (orphans only) |

Already fine, no action: logs (capped 1 MB + one rotated file), tool updates (old versions pruned), cookie copies (swept after an hour), crash-report queue (capped), transcript and preview temp folders (deleted after each fetch), thumbnails (never stored, YouTube URLs), finished clips (temp folder removed after save). History has a 200-row cap and a Clear cache button in History already exists.

## Plan

1. **Engine — drop the ffmpeg-static copy from packaging.** Keep it as a dev-only fallback (devDependency or `files` exclusion). Test: packaged `--dir` build has no `node_modules/ffmpeg-static`; clip still cuts with `bin/ffmpeg`. Negative control: the test fails on today's build.
2. **Engine — leftover downloads (Liam, 29 Nov, replaces the 7 days + 3 GB card pick).** Delete ytclip- leftovers once unused for 1 day (never a folder in use); sweep at launch and hourly while open. No cap. A retry after a day downloads again.
3. **Engine — prune the PO-token helper at vendor time** (`tools:refresh-pot` / bundle step): remove `youtubei.js/bundle`, `*.map`, `*.d.ts`, `*.md`. `canvas`: remove only after a Mac check mints a token without it (add to mac-test-list.md); otherwise keep.
4. **Engine (main) — stop the per-launch screen copies.** At launch, before the window loads, clear the HTTP and code cache of earlier `127.0.0.1` ports (or cap `disk-cache-size` at ~50 MB). Keep cookies and storage untouched.
5. **Engine (main) — settings file.** Write compact JSON; coalesce bursts (at most one write per ~300 ms, flush on quit and before-unload); keep `.bak` behaviour. Test: a burst of 50 sets makes ≤2 writes and every value survives a relaunch.
6. **Renderer — orphan pruning.** On launch, drop `markerMemory` and `videoActivity` entries for videos that are in no campaign, bank, history or open tab. Main: keep the newest 3 `settings.json.corrupt-*` copies.

Order: 1, 3, 4, 5 now (no visible change), 6 after, 2 after the card.
