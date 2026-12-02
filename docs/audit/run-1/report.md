# Full functional audit, run 1: report

Audited: `xxxxxLiam/stream-trimmer` `rebuild/canvas` at `49c9a21` (14.0.0, the version about to ship) and the public site `xxxxxLiam/clipr` at `c243efa`. 25 Nov 2026. The audit changed no product code. Map: [inventory.md](../inventory.md). Fixes: [action-plan.md](action-plan.md), [briefs/](briefs/), live status [fix-status.md](fix-status.md).

## How it ran
- Baseline: `npm run check` passes (954 tests, 0 failing, typecheck and lint clean).
- Seven area helpers ran at once, each in its own git worktree with a private Electron copy and fake yt-dlp (real ffmpeg and deno), driving the real packaged-shape app with clicks and keys. 99 user stories in total.
- A separate helper re-ran every blocker and major from scratch per area (`verify/`), adjusted severities, and named the root-cause line. Every re-checked blocker and major reproduced; none was a false alarm.
- Briefs went to the owning threads as each area was confirmed, so fixing started while later areas were still being tested.

## Counts (after the re-check, before dedupe)

| Area | Blocker | Major | Minor | Polish | Total |
|---|--:|--:|--:|--:|--:|
| A First run, settings, campaigns, sign-in | 1 | 4 | 8 | 4 | 17 |
| B Core loop: open, watch, mark | 0 | 2 | 9 | 2 | 13 |
| C Making clips, Export, History, videos | 0 | 3 | 11 | 1 | 15 |
| D Editor handoff (Final Cut first) | 0 | 5 | 7 | 3 | 15 |
| E Engine, data, security | 0 | 4 | 6 | 5 | 15 |
| F Help, tips, layout, accessibility | 0 | 1 | 13 | 3 | 17 |
| G Website | 0 | 1 | 5 | 3 | 9 |
| **Total** | **1** | **20** | **59** | **21** | **101** |

Duplicates across areas (counted once in the action plan): A-8 = C-9 (dead end-card buttons), A-12 = NEW-F1 (Space on a focused button), B-13 overlaps F-6 (Ctrl+W). **98 unique problems.**

Severity changes on re-check: A-1 major → **blocker**; A-7 minor → major; E-4 minor → major; A-5, B-2, C-3, C-6, D-7, F-1 major → minor; A-14 minor → polish.

Not bugs (listed so they aren't re-reported): the 10-minute clip cap is intended (B-2 is only that it's silent); scissors as the default tool is intended (B-1 is the hint); the missing sign-in skip/paste/disconnect UI was dropped by the 24 Nov sign-in cards (A-14 is dead code); 360p when signed out is the engine's deliberate rule (A-1 is that nothing leads to signing in).

## Top risks
1. **Every clip comes out at 360p for everyone (A-1, blocker).** The browser sign-in sweep never runs, so the "Sign in for 1080p" pill never appears, and the held 360 is written into each campaign and sticks after signing in.
2. **Final Cut wiring (D-1, D-3, D-4, D-5, D-6).** The FCPXML itself is valid (224/224 against the DTD), but the campaign's Event was ignored, clips from one video landed in another video's event, failed handoffs were silent, an old look was lost on upgrade, and a look with a title broke every project.
3. **Lost or wrong work:** Undo after Original + ES left the original on disk and the moment cut (C-5); a corrupt settings file silently became an empty app (E-3); a wrong-typed setting crashed every launch (E-4); a campaign delete stayed armed so one later click deleted it with its bank (A-7).
4. **Names and campaigns don't follow the spec:** files were named by the old pattern, not the clip name (C-1); campaigns had no daily quota, no own folder, and the wizard was the pre-rebuild form (A-2, A-3, A-4).
5. **Dead ends with no next step:** raw "exitCode=1" on a failed open (B-4), a tool check that never re-probes (E-1), a crash screen with no Send report or Copy details (E-2), and Send report that can never send because the relay doesn't exist yet.

## Bugs by area (blockers and majors; every finding is in `areas/<X>.md`)
- **A:** A-1 360p for everyone (blocker); A-2 no daily quota; A-3 no folder per campaign; A-4 old wizard; A-7 armed delete.
- **B:** B-3 joined-section drag lands on the wrong time; B-4 raw yt-dlp error, no retry.
- **C:** C-1 name never reaches the file; C-4 the "Copy format" sheet can't be pasted; C-5 Undo with dubs.
- **D:** D-1 Event ignored, no keyword per video; D-3 silent failures; D-4 old look lost; D-5 clips in the wrong event; D-6 look with a title breaks projects.
- **E:** E-1 tool check never re-probes; E-2 crash screen; E-3 corrupt settings wiped; E-4 crash on every launch.
- **F:** F-2 tip card swallows Enter, keyboard users can't turn tips off.
- **G:** G-1 the site showed screenshots of the old design.

## Verified working (highlights)
Per-video isolation across switching and relaunch; transcript with unicode/RTL, rolling captions and 5,000 cues; markers and Trim next flag; real ffmpeg cut and join durations; four downloads at once with cancel and resume; kill mid-download loses nothing; loopback-only engine with Origin/Host checks; path safety on save; cookie jar mode 600; a 5,000-row bank boots in 1.6 s; 300 concurrent settings writes; the channel exporter is absent from the public bundle; no unnamed controls and every scrollable region reachable by keyboard; no text under 12px or colours outside the tokens; site download links match the release asset names.

## Unverified here (needs real YouTube, a Mac or Windows)
Real downloads, transcripts, dubs and 1080p once signed in; Final Cut, Premiere, Resolve and CapCut opening and importing (see the "For Liam's Mac" checklist in `areas/D.md`); installers, signing and auto-update; the report relay (not built yet: it needs hosting from Liam); native dialogs, drag-out and OS drop onto the window; screen-reader speech.

## Fix progress at the time of writing
All 98 unique problems are briefed to owning threads (see [fix-status.md](fix-status.md)); PRs #77, #79, #80, #81, #82, #83, #86, #87, #89, #90 are in, and the clipr site PR #1 is merged. Run 2 starts when every brief is done.
