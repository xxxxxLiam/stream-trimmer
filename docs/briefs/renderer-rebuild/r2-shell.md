# R2 Renderer: Shell and panel system (Phase 1)
Title: "Renderer: Shell and panels". Owner: Renderer. Starts: prep now, builds after R1 PR 1 (tokens) is in `rebuild/canvas`. Read 00-common-rules.md first.

Board: Main.dc.html (03.2.1 Workspace, built as drawn) and Keyboard.dc.html. Decisions: decisions-current.md "Workspace layout", plus workspace-decisions.md.

## PR 1, panel system with empty slots (ship early: R4, R5 and R6 mount into it)
Left group tabs **Videos | Transcript | Markers**; right group **Export | History**; centre Preview over Timeline. Premiere-style tab strips with + and a menu, sideways overflow with no scrollbar (keyboard reachable), resizable groups, close and bring back a panel, and a Panels menu with Reset layout and Save layout (layout saved per user). Export a small slot API (for example `registerPanel(id, Component)`) and placeholder panels so R4 to R6 build in parallel without touching shell files. Remove `WorkspaceTabs` (one video at a time). Message R4, R5 and R6 when it merges, with the slot API.

## PR 2, top bar and bottom bar
Top bar as drawn: window dots, campaign chip with "2 of 3 today" and its menu (the menu's "<Campaign> settings" row opens the campaign form, which R3 builds; leave a clear hook), plain title, and the icon-only Panels | Help | Settings with active states (Help and Settings open R3's drawers). Bottom bar full width: tools on the left (pointer, clip, flag, hand, zoom, wired by R4 through a shared state hook), the export sentence "Makes 2 clips [Original + ES] to [~/Clips/Acme]" in the middle, with each value a slim button (spec: docs/plans/export-footer-plan.md; the audio button shows only on videos with dubs, as in auto-dub-plan.md), and zoom with Fit on the right. Replace and delete `AppHeader`, `ThreeColumnLayout`, `ColumnToggle`, `ColumnHandle` and `AppFooter`. Parity: the whole workspace frame at 1440×900 with placeholder panels, and again after R4 to R6 land (the integrator runs that).

Rename the right panel "Clips" to "Export" everywhere (tab strip, toggle, tips, Keyboard labels, docs). Things made are still "clips".

## PR 3, late decisions (see 01-late-decisions.md)
"Restart to update" pill in the top bar (from Engine brief 2's update-ready event; build against its typed IPC, and use a fixture until it lands). Footer "at 360p" plus "Sign in for 1080p" pill (opens R3's Help sign-in page). First clip: no campaign chip before a campaign exists, footer "Makes 1 clip to Downloads/Clipr". One global paste handler that routes by content. Delete `YouTubeStatusChip` and `UpdateStatus` once replaced.
