# Brief: Renderer: Start, Settings and Help — audit run 1 fixes (part 1: start screen, crash screen, settings safety)

Owner: **Renderer: Start, Settings and Help** (Sonnet medium). Rules: `docs/briefs/renderer-rebuild/00-common-rules.md`. Branch off `rebuild/canvas`, PR into `rebuild/canvas`, `[skip release]` in every commit subject, `npm run check` passes on the exact pushed tree. Behaviour fixes only; don't redo parity layout work.

Evidence: `docs/audit/run-1/areas/area-b.md` (B-4, B-7), `areas/E.md` (E-1, E-2, E-3, E-4), re-checks `verify/B.md` and `verify/E.md`, scripts and proof under `/mnt/project-files/audit/run-1/`. Renderer paths below are under `src/renderer/src/`. The engine halves of E-1, E-3 and B-4 are in the Engine: Updates and sign-in brief; build against its API (agree the shape with that thread if needed).

**Files you own for this brief:** `features/start/**`, `shared/components/ErrorBoundary.tsx` (+ a new crash screen component in `shared/components` or `features/help`), `features/help/**` (reports), `features/campaigns/hooks/CampaignContext.tsx`, `shared/utils/campaigns.ts`, `routes/App.tsx` (only the Start/crash/restore wiring).

## Bugs, grouped by root cause

### 1. Start screen when opening goes wrong (B-4 major, B-7 minor, E-1 major renderer half)
- **B-4** A private or failing video shows raw yt-dlp text ending "exitCode=1" on the Start screen (`useStartController.ts:67`), with no retry and no way back to the video list; the failed link is also saved as a video (`App.tsx:504-505`). Fix: show the engine's plain sentence under the link box with **Try again**, keep the user in the workspace when they already have videos open, and don't save a link that never opened.
- **B-7** A slow open shows a bare Start screen with no progress. Fix: the link box shows "Opening…" with the existing Preparing loop until info arrives or fails.
- **E-1** Try again on "The download tools could not start" only re-reads the cached answer (`useToolsStatusQueries.ts:40-43`), and a pasted link is held while not ready (`useStartController.ts:30`). Fix: Try again re-asks the engine (which now re-probes), and a pasted link is tried anyway.

### 2. Crash screen (E-2 major)
`ErrorBoundary.tsx:23-47` offers only Try again and Reload window plus the raw JS message. decisions-current.md "Help, tips and reports": reopen where you were, a one-line note, **Copy details**, and **Send report** (pressing it is the consent; wording in docs/plans/action-plan.md "Optional crash report"); if it can't send: "Saved. Clipr will send it when it can." and retry on a later launch. Fix: build that screen, no raw message on screen (it goes into the details), and queue the report through the existing `pendingReports` path. Also: when the renderer process itself dies, main only logs it (`src/main/modules/logger/logger.ts:130-135,164-169`) — ask the Engine thread to reload the window on `render-process-gone` so this screen can show; the reload part is theirs.

### 3. Bad settings values (E-4 major, E-3 renderer half)
- **E-4** `clipper.clipsDir` of a wrong type (number, object, true, array) crashes on every launch, and both crash buttons crash again (`CampaignContext.tsx:114-115` no type check, throws at `shared/utils/campaigns.ts:316`). Fix: validate every persisted value on read and fall back to the default for that one key (never crash, never wipe the rest).
- **E-3** When the engine reports it restored settings from the backup, show one quiet line on launch ("Clipr restored your settings from <time>").

## Definition of done
- B-4, B-7, E-1 (renderer), E-2, E-3 (renderer), E-4 fixed; `scripts/verify-E/` and `scripts/verify-B/v-openfail.cjs` show the expected results.
- A renderer test per fix (`npm run test:renderer`), each with a **negative control**: revert, watch it fail, restore. List them in the PR body.
- A part 2 for this thread will follow from the first-run/settings/campaigns and help areas; keep this PR to these IDs.
- Reply to Planning: Full functional audit with the PR link when done.
