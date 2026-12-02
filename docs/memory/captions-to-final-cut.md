---
name: captions-to-final-cut
description: Captions feature (Liam, 29 Nov) — optional captions in Final Cut projects, copies of his own caption template. Brief, status, PRs.
metadata:
  type: project
  modified: 2026-11-29T10:53:08.984Z
---

Liam approved (29 Nov): captions copy his own template ("Glow Caption"), split "3 words, a 4th
only if it still fits" chars (default 16 chars/3 words). Brief: `briefs/engine-captions-to-final-
cut.md`; plan: `plans/transcript-captions-plan.md`. Captions are Motion-template `<title>`s
connected above the clip (no native `<caption>` element), role `subtitles.*`.

**Status: all 4 pieces landed/open as of PR #336 (29 Nov) — feature complete end to end.**
- `captionSplit.ts` (#324) — chunking + timing rule.
- `captionLook.ts`/`parseCaptionStyle` (#327) — extracts the style from an exported `<title>`.
- `transcriptWords.ts`'s `captionWordsInRanges()`, `App.tsx`'s `recordSaved`, `fcpxml.ts`'s title
  emission, `EditorHandoff.tsx`'s `projectOptions()` campaign wiring (#336) — the full pipeline:
  cut-time word capture → style/limit lookup → emitted `<title>`s in the sent FCPXML.
- All 4 PRs sent to the Renderer thread to merge (I can't self-merge). #336 merged into
  rebuild/canvas 29 Nov (tip 5363df8), full check green on the merged tree. **Feature is fully
  landed** — nothing left queued for captions unless Liam asks for the History re-send case.

**Scope cut:** only the immediate cut-time send carries captions; a History re-send
(`inEditor.ts`) does not, since `captionWords` is deliberately not persisted onto `DownloadEntry`
(would grow settings.json — see [[storage-efficiency-plan]]). No UI offers that re-send yet, so
not a visible gap.

**DTD lesson for future title/caption work:** reusing a saved style's own `text-style-def` id for
every emitted title breaks once a document has >1 caption (duplicate id) — `xmllint` against the
real FCPXML DTD caught this and a param/text/text-style-def ordering bug that manual review
missed. Mint a unique id per title.

**Still needed:** a `mac-test-list.md` line for real-Final-Cut-import verification (can't be done
from cloud).

Renderer thread: cmsg_01Mb49fuBpiTf3wz5J2iKag8SiM3tSSn1k4xyJ1jUZBb4Q ("Renderer: Foundation and
parity").
