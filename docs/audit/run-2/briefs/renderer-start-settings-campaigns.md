# Brief: Renderer, Start, Settings and Help — audit run 2, area A (start, campaigns, sign-in)

Owner: "Renderer: Start, Settings and Help" (A2-3 included here since it's a quota reading; coordinate with Shell and panels if TopBar is theirs). Findings with steps and proof: `run-2/areas/A.md`; scripts `run-2/scripts/A/`. Base: current `rebuild/canvas`. PR into `rebuild/canvas` with `[skip release]`; R1 merges once full `npm run check` (typecheck, tests, lint) passes on the merged tree.

The major A2-1 (rejected saved session) is being re-checked on the current tip and will follow as an addendum if confirmed.

1. **A2-2 (minor)** a clip made in the first seconds after launch goes out at 360p with a "sign in" toast, though the sweep then finds a session. `shared/utils/youtubeConnection.ts`: the sweep's busy state counts as signed out. While the sweep runs, wait for it (or say "checking sign-in") before choosing quality; never show the sign-in toast for a busy sweep.
2. **A2-3 (minor)** the top bar never becomes "Done for today" (the end card does) and over quota reads "3 of 2 today" (`modules/layout/components/TopBar.tsx:33-45`). Match the end card: done state at quota, no "3 of 2".
3. **A2-4 (minor)** "A/B" and "A:B" share the folder "A-B", so clips mix (`shared/utils/campaigns.ts:114` `folderNameOf`, `:162` checks names, not folders). The name check compares folder names; a clash is refused with a plain sentence.
4. **A2-7 (minor)** the new-campaign form does not take focus (`CampaignForm.tsx` / `CentredDialog.tsx`): focus the first field on open.
5. **A2-5 (polish)** double-clicking "Delete campaign" deletes it (`SettingsDrawer.tsx:41,115`): the confirm arms only after a short delay (or ignores a second click within ~400 ms).
6. **A2-8 (polish)** the "Saved" toast stays until dismissed and covers the footer and sign-in pill (`routes/App.tsx:141`): auto-dismiss, and never cover the pill.

Definition of done: a test per item with a **negative control** (revert, fail, restore) noted in the PR; re-run the matching `scripts/A/` script and attach output; full `npm run check` green; no GitHub Actions; reply to "Planning: Full functional audit" with the PR link. Not verifiable against real YouTube: say so.
