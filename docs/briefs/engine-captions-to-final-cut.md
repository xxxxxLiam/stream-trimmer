# Brief: Captions into the Final Cut project (Engine "Transcript, names, dubs, handoff")

From Planning, 29 Nov 2026. Approved by Liam on cards, 29 Nov 05:10–05:11 UTC: (1) captions are copies of his own caption template, (2) word rule "3 words, a 4th only if it fits". Full plan with the evidence: docs/plans/transcript-captions-plan.md. Decisions: docs/plans/workspace-decisions/index.md (29 Nov).
The settings UI (where the switch and limits sit) is still on a design card; build the pure parts now and leave the UI to the Renderer.

## 1. Caption style from an export (common, pure; same pattern as `src/common/utils/fcpLook.ts`)
- Input: a Final Cut XML export of a project with at least one caption title on it. Take the first `<title>` whose role starts with `subtitles`, else the first `<title>` connected to a clip.
- Keep: its `<effect>` resource (uid, name, src), its `<param>` children, `<text-style-def>`, the role, the lane. Rename refs as fcpLook does. Drop `offset`, `start`, `duration`, the `name` and the text.
- `found` words for the UI: template name plus font, e.g. "Glow Caption, Avenir Next Condensed".
- Samples: briefs/captions-samples/Info.fcpxml (Liam's real export, 20 MB, read in portions) and glow-caption-title.xml (one Glow Caption effect line plus one title block, a ready fixture). The template Liam sent (briefs/captions-samples/Glow Caption.moti) are only reference: the export is the source because the colour and size he sets in Final Cut live on each title, not in the .moti.
- No style saved: Final Cut's Basic Title in role "Subtitles" (check uid against Apple's DTD and a real export before shipping).

## 2. Splitter (common or renderer shared, pure)
`splitCaptions(words, { maxChars = 16, maxWords = 3 })` over timed words (`VttLine.words`).
- Add words in order. A caption never passes maxChars, except a single word longer than maxChars, which stands alone.
- Stop at maxWords, except a (maxWords+1)th word may join when the caption still fits maxChars. Never more than maxWords+1.
- Break early after a word ending in . ? ! or , and before a word that follows a pause of 0.35 s or more. (YouTube auto-captions have no punctuation, so pauses carry the sentence breaks.)
- Timing: starts at its first word; ends where the next caption starts (back to back, as in Liam's projects: 2,007 of 2,042 gaps are zero); at a pause over 1 s, ends 0.2 s after its last word's end.
- Lines without word times (hand-made YouTube captions): split the text the same way, share the line's time across chunks by character count.
- Tests from Liam's own chunks: "There is an encouragement to have somebody wake you up?" -> "There is an | encouragement | to have somebody | wake you up?"; "he would wake up" stays one caption at 16 chars; a 17-char single word stands alone. Negative control per CLAUDE.md.

## 3. Emit into the project (`src/renderer/src/shared/utils/fcpxml.ts`)
- When the campaign has captions on: for each clip project, connected `<title>` elements on lane 1 above the clip, one per caption, using the saved style (its params and text-style-def copied, the `<text>` replaced, `name` = the caption text). Clip-relative times: map each word through the clip's sections (joined clips: through the joined timeline); drop words outside the sections.
- Rational times snapped to the project frame duration, as the clip times already are. Only DTD-declared elements, in DTD order; write the look's version when a look is set.
- Validate the output with the existing DTD check. Real Final Cut import cannot be checked from cloud: add a line to docs/plans/mac-test-list.md.

PR per change, [skip release], `npm run check` on the pushed tree.
