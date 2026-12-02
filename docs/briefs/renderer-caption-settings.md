# Brief: Caption settings on the Final Cut page (Renderer)

From Planning, 29 Nov 2026. Liam picked A (docs/plans/workspace-decisions/index.md, 29 Nov). Sheet: design/options/caption-settings.png, option A.
Engine builds the style parser, splitter and FCPXML emission (docs/briefs/engine-captions-to-final-cut.md); this is the settings UI and the per-campaign storage that feeds it.

- Under "Timeline" on the campaign's Final Cut Pro page: "Captions" row with a switch, off by default.
- When on: a caption style list, which works like "Your look" (`FinalCutLook.tsx`): with no saved style it is a drop zone; otherwise saved styles, this campaign's ticked, plus "Upload a new caption style…". One line below it says "Found: <template>, <font>" and links "How to make this file" (steps: in Final Cut, put one caption on a clip in a project, then File, Export XML). A bad file gives one sentence in error red text, never a fill.
- "Characters" and "Words" steppers side by side, 44px tall (defaults 16 and 3; characters 6–40, words 1–6).
- Under them, chips for one example line run through the real splitter with the current numbers ("There is an encouragement to have somebody wake you up?"), so a change shows at once.
- Stored per campaign next to the look. Tokens only, logic-free component, a controller hook, and no scrollbar.
- Tests: the settings persist per campaign, the example updates with the steppers, and the switch defaults to off. Negative control. PR per change, [skip release], and `npm run check` on the pushed tree.
