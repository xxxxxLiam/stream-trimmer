# Clipr feature inventory (audit cycle starting 25 Nov 2026)

Scope: `xxxxxLiam/stream-trimmer` branch `rebuild/canvas` at `49c9a21` (the version about to ship, 14.0.0), plus the public site `xxxxxLiam/clipr` (`main`, `c243efa`). The audit changes no product code.

Note: the repo also holds an older `docs/audit/inventory.md`, `audit/run-1` and `audit/run-2` (21 Nov, version 4.x, before the rebuild). They are history. This cycle's files live only in `/mnt/project-files/audit/`.

## 0. How to run it

| What | Command |
|---|---|
| Install | `YOUTUBE_DL_SKIP_DOWNLOAD=true npm ci` (without the variable, youtube-dl-exec's postinstall hits GitHub's API rate limit and npm ci fails), then `node node_modules/electron/install.js` |
| Build the packaged-shape app | `npm run build:electron` (writes `dist/`, `out/`, and real yt-dlp/ffmpeg/deno into `resources/bin`) |
| Unit and component tests | move `resources/bin` aside first, then `npm run check` (baseline 25 Nov: 954 tests, 928 pass, 0 fail, 26 skipped; typecheck and lint clean) |
| Drive the real app | `audit/harness/app.cjs` `launchApp({cwd, seed, label})` under `xvfb-run -a --server-args="-screen 0 1440x900x24"` (see `audit/harness/README.md`) |
| Fake YouTube | `node audit/harness/make-stub-root.cjs <root>` + `cp audit/fixtures/fixture.mp4 <root>/`; script it through `<root>/stub.json`. ffmpeg and deno stay real. |
| Seed data | `audit/harness/fixtures/*.json` (Workspace, Preview*, Export*, Settings*, Help*, SignIn, UpdateFlow…), `podcast214*.vtt` transcripts, `fakeYT.js` stands in for the YouTube player |
| Test accounts | none exist and none are needed: there is no Clipr account. The only "account" is the user's own YouTube session (a cookies file), which cannot be exercised here. |

**Parallel isolation.** The packaged-shape app reads binaries from `node_modules/electron/dist/resources/bin` (`process.resourcesPath`), not from `cwd`, so two helpers sharing one checkout overwrite each other's stub. Each helper gets its own git worktree (`/home/user/audit-wt/<area>`) with a hard-linked private copy of `electron/dist`, built by `mkwt.sh`, and links its own stub root into that copy. Every launch already gets its own user-data dir and a free port.

### Not provable in the cloud (labelled "unverified" in findings)
- Real YouTube info, transcripts, media and dubbed audio (network policy returns 403).
- Signed-in behaviour (no session; the user's must not be used).
- Final Cut, Premiere, Resolve and CapCut actually opening and importing (macOS/Windows only). FCPXML is checked as data and against the bundled DTD.
- Installers, signing, auto-update install (needs packaged builds per OS).
- The crash-report relay (Liam's own service; its URL is not reachable or not configured here).

## 1. Apps and surfaces

| App | What | Who |
|---|---|---|
| Desktop app (Electron main + preload + React renderer) | the product | the clipper |
| Engine (Express on 127.0.0.1, random port, inside main) | yt-dlp, ffmpeg, deno jobs | renderer only |
| Symbols window (second BrowserWindow) | symbol palette | the clipper |
| Public site `clipr` (GitHub Pages, `index.html`) | landing page and download links | prospective users |
| Release workflow (`.github/workflows/release.yml`) | builds and uploads installers to `clipr` releases | Liam (on his word only) |

### Screens and overlays (renderer)
Cold start (paste link, folder chip) → Workspace. Workspace = top bar (campaign chip with "N of M today", title, Panels | Help | Settings), panel groups with tab strips: left **Videos | Transcript | Markers**, centre **Preview**, right **Export | History**, full-width **Timeline** (Source lane, Clips lane, optional Transcript lane, ruler, filmstrip) and bottom bar (tools pointer/scissors/flag/hand/zoom, export sentence, zoom slider + Fit). Overlays: Settings drawer (Campaigns, campaign form incl. Final Cut library/event/look, Clips folder, notifications, auto-update), Help drawer (search, answers, shortcuts, sign-in, report a problem, about), Campaign menu and wizard, Panels menu, Clip split-button menu (Save to folder, Premiere Pro, Final Cut Pro, DaVinci Resolve, CapCut), Import drawer (bulk moments), Channel data drawer (owner machines only), end card (Next video, Done for today), full-screen preview, tips cards, update pill, sign-in surfaces, crash/ErrorBoundary screen.

### Engine endpoints (loopback)
| Method | Path |
|---|---|
| POST | `/api/info`, `/api/transcript`, `/api/comments`, `/api/download`, `/api/download/cancel`, `/api/auth/youtube/status`, `/api/cache/clear`, `/api/channel/export`, `/api/channel/export/cancel` |
| GET | `/api/download/progress`, `/api/cache/usage`, `/api/tools`, `/api/channel/export/progress`, and the UI catch-all |

### IPC channels (`src/common/ipc/channels.ts`, 46)
Files (`file:*`, `clip:save`, `export:save`, `dialog:pickDirectory`, `file:undoClip`), editor handoff (`editor:*`, `dialog:pickFcpLibrary`, `fcpLook:pick`, `fcpLook:read`), YouTube session (`youtube:*`, `shell:openYouTubeSignIn`, `signin:*`, `system:browserOrder`, `system:defaultBrowser`), clip names (`clipNames:prepare`, `clipNames:suggest`), diagnostics (`diagnostics:*`), settings (`settings:all`, `settings:set`), updater (`updater:*`), symbols (`symbols:open`), system folders, owner gate (`owner:check`).

### Background jobs
Download jobs + progress channel + resume cache; tool checks and silent yt-dlp updates (`maintenance/toolCheckSchedule`); cookie checks; stale-clip cleanup; auto-updater; clip-name session warm-up; channel export (owner); pending crash reports retried on launch.

### Persisted state (`<userData>/settings.json`, mirrored to localStorage)
`clipper.` + activeCampaign, appPrefs, audioLanguages, authSource, autoUpdate, bank, campaignPrefs, campaigns, clipDestination, clipsDir, cookieBrowser, dataDir, dataDirConfirmed, downloads, editorHandoff, fcpLookMigrated, fcpLooks, flags, markerMemory, panelLayout, panelLayout.saved, pendingReports, saveDir, saveDirNames, saveDirs, signInSkipped, tips.on, tips.seen, toolsCheckedAt, transcriptLane, workspaces. Bank, campaigns, workspaces, downloads and fcpLooks grow with use.

## 2. Roles
One human role (the clipper). One build-time/owner-machine gate (channel data exporter) checked client-side over a salted machine id and compiled out of public bundles. No accounts, no payments, no admin, no multi-user data. **Roles, switching users, money and calculations sections of the protocol are N/A**, except: switching campaigns mid-task (a workspace switch) and quota counts ("2 of 3 today"), which must agree across chip, end card and Export.

## 3. Functions by area (the parallel split)

### A. First run, start, settings, campaigns, sign-in
| Function | Inputs | Outputs | Data |
|---|---|---|---|
| Cold start paste (button, Ctrl V, typed) | URL text | opens workspace or plain error | workspaces |
| Folder chip / Clips folder (Change) | directory | path | clipsDir, saveDirs |
| Campaign wizard and form (name, clips a day, extra seconds, folder, languages) | form | campaign | campaigns, activeCampaign |
| Campaign chip menu, switch campaign, "<Campaign> settings" | selection | rebinds folder, quota | activeCampaign |
| Quota "N of M today", Done for today, day rollover | clips made, clock | counts | campaignPrefs, downloads |
| Settings: notifications, auto-update | toggles | prefs | appPrefs, autoUpdate |
| YouTube sign-in (browser sweep, cookies.txt pick/drop/paste, probe, disconnect, skip) | file/text | session or plain refusal | cookie file, authSource, signInSkipped |

### B. Core loop: open, watch, mark
| Function | Inputs | Outputs | Data |
|---|---|---|---|
| Open a video (paste, Videos list, Next video Shift N) | URL | info, transcript, filmstrip | workspaces |
| Preview: play, J/K/L, ±5 s, speed, loop (Cmd/Ctrl L), volume, full screen, Esc | keys/clicks | playhead | — |
| Timeline: drag range, scissors, I/O, M flag, hand, zoom, Fit, scrubber | pointer/keys | range, flags | workspaces, markerMemory |
| Joined clip: + section, chips in play order, total, fold of far-apart sections | ranges | one joined clip | workspaces |
| Transcript: follow, click line, drag to set range (snap to words), find-in-page with up/down, copy menu | text | range, matches | transcriptLane |
| Markers: list, "Both have a range" + Join, Trim next flag | flags | ranges | markerMemory |

### C. Making clips, Export bank, History, videos
| Function | Inputs | Outputs | Data |
|---|---|---|---|
| Clip (button, Cmd/Ctrl Enter), dimmed reason, destination menu (sticks) | range, destination | job | clipDestination |
| Export sentence ("Makes N clips [Original + ES] to [folder]"), Audio languages | dubs, folder | job options | audioLanguages |
| Export rows: Preparing → progress → done, 8 s Undo ring, Show in folder, In editor, Failed row + retry | job | file on disk | downloads, disk |
| Auto names (two words, offline), rename on timeline, repeats "2", language "ES" | transcript | file/project name | — |
| History by day, pill search | query | list | downloads |
| Import drawer (bulk moments into the bank) | pasted text | bank rows | bank |
| Videos list: switch, remove, mark done, Next video, end card | selection | — | workspaces |

### D. Editor handoff (Final Cut first)
| Function | Inputs | Outputs | Data |
|---|---|---|---|
| Final Cut: library (.fcpbundle) + event per campaign, keyword collection per source video, FCPXML write + open | campaign, clip | .fcpxml, Final Cut opens (unverified) | editorHandoff, campaigns |
| Final Cut look: upload .fcpxmld/.fcpxml/.txt/.xml (pick or drop), parse scale/colour/volume, saved looks list, per-campaign pick, No look, delete only when unused, migration of old `lookXml` to "My look", "How to make this file" steps | file | look applied to every project | fcpLooks, fcpLookMigrated, campaigns |
| Premiere, Resolve, CapCut: open + show file in Finder/Explorer; Windows editor discovery | clip | editor opens (unverified) | — |
| Drag a clip out, copy files | — | file drop | disk |

### E. Engine, jobs, data and security
| Function | Inputs | Outputs | Data |
|---|---|---|---|
| Endpoint validation, loopback-only, CORS, body limits, wrong verbs | HTTP | JSON or plain error | — |
| yt-dlp args, ffmpeg cut/concat, joined clips, 1080p-or-best MP4, dubbed tracks, quality check | job | file | disk, cache |
| Concurrency, cancel, retry, resume cache, cache usage/clear | jobs | — | cache |
| Tool status and silent yt-dlp update | — | tools | toolsCheckedAt |
| IPC argument validation, path safety, owner gate (both layers), no secrets in code | IPC | — | — |
| Settings persistence: corrupt/old-shape settings.json, huge bank, migrations | state | app boots, nothing lost | all keys |
| Diagnostics, crash screen, Send report / pending reports retry | — | report | pendingReports |
| Updater logic (check, ready, restart) | — | — | autoUpdate |

### F. Help, tips, layout, accessibility
Help drawer search (synonyms), answers, shortcuts, report a problem; tips (never first launch, max 3 steps, skip/turn off, replay from Help); update pill; Symbols window; panels (move, group, resize, close, Panels menu ticks, Reset/Save layout); keyboard reach of everything scrollable; screen-reader labels; small window, large text, wide desktop; token and contrast rules; no visible scrollbars.

### G. Website (`clipr` repo)
Landing page copy versus the app, download links versus release artifact names (`Clipr-macOS-AppleSilicon.dmg`, `Clipr-Windows-x64-Setup.exe`, `Clipr-Linux-x64.AppImage`), unsigned-app instructions, mobile and desktop layout, accessibility, broken links, SEO basics.

## 4. Automated coverage today
954 node:test tests across main, preload, common, scripts and renderer (component tests render with the test DOM). The parity tool compares screens with the canvas; that is the Renderer threads' work and is out of this audit's scope. Nothing drives full user stories end to end except the audit harness.

## 5. Run 2 update (25 Nov, `rebuild/canvas` at `150c05f`)
Baseline: `npm run check` passes, 1201 tests (1175 pass, 26 skipped, 0 fail). 43 commits since run 1 (`git log 49c9a21..150c05f`). New or changed surfaces to cover:
- **Final Cut layouts** (Layout row in the campaign form: four templates with a live tree preview — Export event with a folder per video, event per video, per day, flat; `importLayout` in `shared/utils/fcpxml.ts`; `fcpLastLayout` key; which layouts each editor honours). Owner area D.
- **Crash-report relay**: Cloudflare-style Worker in `relay/` (not deployed), `sendReport` IPC through main with a queue; the renderer's own pending list is gone; crash screen after a renderer crash (`crashed=1`). Areas E and F.
- **Settings safety**: atomic write + `.bak` restore with `settingsRestoredAt`, key allow-list, window navigation guard and CSP, openExternal scheme filter, update checksum, orphan yt-dlp reaping. Area E.
- **Sign-in sweep at launch**, 1080p cap, no per-campaign quality; campaign form A in the wizard; quota default; folder per campaign; rename from the campaign view. Area A.
- **Making clips**: name = file, Undo takes every language, padding, mark-cut, serial queue, Cancel ("Stop making it"), failure causes, end-card buttons; Export menu "Add to Export" with Import moments and Add a moment; bulk import sheet + paste box. Area C.
- **Core loop**: range cap and In/Out rules, drag keeps its axis, hint per tool, word snapping, shuttle stop on blur, Space on focused controls, scheme-less links, no browser tab chords, picked In/Out persists. Area B.
- **Shell**: one top bar, panel moves between groups, fit sides, zoom cap, midnight count, Symbols close; Help/tips focus and key fixes; lockup C (outlined mark + Clipr). Area F.
- **Website**: landing page redesign (clipr PR #1). Area G.

## 6. Run 3 changes (aaa7abc, 25 Nov)
Since run 2 (150c05f): making-clips attempt record, Ctrl B, Undo by moment id, failure codes per cause (#119, #123, #135, #155); timeline tools A/B/D/F/H/Z, Range tool, zoom/pinch anchoring, vertical scroll, taller Source track (#120, #126, #128, #151, #153); out point past the end clamps with a dim line (#156); Start fresh dialog with backup (#132, #137, #158); campaign clip length range (#145); Final Cut settings sub-page and timeline format per kind incl. "look" (#137, #138, cb290e5); shared sign-in signal (#130); update downloading pill (#152); window drag strip on start and crash screens (#157). Released as v18.0.0 up to #145. Helper worktrees: `/tmp/claude-0/audit/mkwt3.sh <name>` (base `/home/user/audit-wt/r3-base`).
