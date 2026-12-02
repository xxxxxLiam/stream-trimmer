# Brief: Renderer: Shell and panels — audit run 1 fixes

Owner: **Renderer: Shell and panels** (Sonnet medium). Rules: `docs/briefs/renderer-rebuild/00-common-rules.md`. Branch off the latest `rebuild/canvas`, PR into it, `[skip release]`, `npm run check` on the exact pushed tree. Behaviour fixes only; don't redo parity layout work.

Evidence: `docs/audit/run-1/areas/area-f/index.md` and `areas/A.md` (A-6), re-checks `verify/F.md` and `verify/A.md`, scripts `scripts/F/`, `scripts/verify-F/`, `scripts/verify-A/v-a6-rollover.cjs`, proof under `proof/`. Paths under `src/renderer/src/`, lines at 49c9a21 (none changed by #77–#90).

**Files you own:** `modules/layout/**` (PanelWorkspace, panelLayout, PanelTabStrip, PanelsMenu, TopBar), `features/workspace/hooks/useDayHost.ts`, `src/main/modules/windows/symbolsWindow*.ts` + `features/symbols/**`, and in `routes/App.tsx` only the per-video mounting of TopBar and tips (`:239`, `:508`, `:531`, `:579-583`). Help/tips internals are with Start, Settings and Help; player keys with Preview and timeline.

## 1. One shell per open video (root of F-1 and F-2's spread)
`App.tsx:508` mounts a TopBar per open video and `:239`/`:531` set up tips per open video, hidden with `display:none` (`:579-583`). With 7 videos open there are 7 Help buttons (6 invisible but focusable) and 7 tip cards, and the visible tip can point at a control in a hidden video. decisions-current.md: one source video open at a time. Fix: mount the top bar and the tips host once, for the open video only. (The Help thread fixes the HelpButton portal and the tip key handler; this removes the duplicates.)

## 2. Panels (F-7, F-8, F-10, F-13 minor)
- **F-7** A panel can't be moved to another group by drag or menu (Alt+Arrow only reorders within a group). decisions-current.md "Workspace layout": panels can be moved, grouped, resized and closed. Add drag to another group's tab strip, and "Move to <group>" in the tab's menu for the keyboard.
- **F-8 + F-10 (fix together)** Mouse-dragged divider sizes are never saved; saved sizes are clamped to the size limits only, never to the window (`panelLayout.ts:166`), so a layout saved on a 1920 screen gives an 8x101 preview at 1160x760; a corrupt layout can hide Preview and Timeline (`:159`). Fix: save mouse drags; on load and on resize, fit side panels to the window so the preview keeps a minimum width; Preview and Timeline can't be lost to a bad file.
- **F-13** In-app zoom (Ctrl/Cmd +, Electron's default) shrinks the preview to 0 px at ~189% on the minimum window (`PanelWorkspace.tsx:53,92` fixed px widths). The fit rule above covers it; also cap zoom so the preview keeps its minimum.

## 3. Top bar day count (A-6 minor)
The "N of M today" chip stays stale after midnight while the app is open (`TopBar.tsx:33`, `useDayHost.ts:28-37`): the top bar keeps "2 of 3" while the menu shows "0 of 3". Refresh at local midnight (and on wake/focus).

## 4. Symbols window (F-11 minor, likely)
No close button; Esc closing it couldn't be confirmed. Add a close button and handle Esc in the window.

## Definition of done
- Each ID fixed; `scripts/verify-F/v1-help-buttons.cjs`, `v5-layout-big-to-small.cjs`, `v4-zoom-matrix.cjs` and `scripts/verify-A/v-a6-rollover.cjs` show the expected results.
- A test per fix, each with a **negative control** (revert, fail, restore), listed in the PR body.
- Reply to Planning: Full functional audit with the PR link.
