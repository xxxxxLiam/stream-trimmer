# Brief: Renderer, Start, Settings and Help — audit run 3, area A (start, campaigns, settings)

Owner: "Renderer: Start, Settings and Help". Findings: `docs/audit/run-3/areas/area-a/index.md` (scripts `run-3/scripts/A/`, proof `run-3/proof/A/`). Run 2's A2-1..A2-7 and V18-F-1 held. PR into `rebuild/canvas` with `[skip release]`; R1 merges once full `npm run check` passes on the merged tree. Do your Final Cut and Help briefs first.

1. **A3-1 (minor)** after the New campaign form closes (Esc or Cancel), the first click on the campaign chip does nothing (`x2-menu-after-refusal.txt`).
2. **A3-2 (minor, likely)** Open on a campaign or Clips folder that doesn't exist yet is silent, since #158 stopped pre-creating folders: create it on Open (or say "This folder will be made with your first clip").
3. **A3-3 (minor)** Settings opened by keyboard leaves focus behind it (31 Tabs to the first control) and Esc drops focus on "Speed": move focus into the drawer on open, trap it, return it to the Settings button on close (as Help does).
4. **A3-4 (minor)** the Start fresh dialog's first focus is a tip button behind it, and Tab leaves the dialog: focus Keep (or the dialog heading) and trap Tab.
5. **A3-5 (minor, likely, Windows)** campaign names `CON`, `NUL.`, `COM1` and a trailing dot are accepted, and become folder names: refuse Windows-reserved names and trailing dots/spaces with a plain sentence (clip names already refuse them, C-15).
6. **A3-6 (polish)** raw `rgba(0,0,0,0.45)` scrim in `StartFreshDialog` and `CentredDialog` breaks the CLAUDE.md token rule: use a named token.

Definition of done: a test per item with a negative control noted in the PR; full check green; reply to "Planning: Full functional audit" with the PR link.
