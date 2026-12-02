---
name: campaign-scoped-name-clash
description: MERGED. Clip-name clash checks (bank import, auto-numbering) are scoped per campaign (Liam, 29 Nov); bank ids like B01 are per-video only, not globally unique.
metadata:
  type: project
  modified: 2026-11-29T05:59:53.443Z
---

Liam, 29 Nov: "if it's different campaigns... that's fine. It's only clips that are named the
same that are from the same campaign that is a problem." Fixed in stream-trimmer PR #321
(into `rebuild/canvas`):

- `checkNames`/`flagNames`/`checkImportNames` (`clipName.ts`, `momentRows.ts`) now key the
  "repeated in paste" and "already in the bank" checks on (name, campaign), not name alone.
  `mergeSections` (same video+name = one multi-section clip, first row's campaign wins) is a
  separate, deliberate feature and was deliberately left untouched.
- Auto-numbering `taken` lists in `App.tsx` (`cutClip`, `addMoment`) and
  `useExportMutations.ts` (`make`) now filter `downloads`/`getDownloads()` by `campaignId`
  before deciding whether a name needs a " 2" suffix — these were previously global/unscoped.

**Standing fact worth knowing:** bank clip ids (`B01`, `B02`, ...) from `nextBankId` in
`bank.ts` are only unique *within one video's bank* — every video in a campaign has its own
B01. A clash message that just names the id (e.g. "already in the bank as B01") is misleading
when the clash is on a *different* video than the one being checked, since that video's own
bank may be empty. Liam hit exactly this and thought it was a bug ("I have no banked videos
but it says duplicate"). Fixed by saying "on another video in this campaign" instead of the id
when `videoId`s differ; still names the id on a same-video clash.

**Resolved (29 Nov):**
- Village Chase: Liam confirmed two differently-named clips can legitimately reuse the same
  source section. Fixed: `flagDuplicates` only blocks by default when the range AND the name both
  match (a true duplicate); a same-range-different-name match now imports with a warning note
  naming the overlapping row and its times (shown on the bank card via `isWarningNote`/
  `OVERLAP_NOTE_PREFIX` in `bank.ts`), not a block. Also in PR #321.
- Two-word clip name rule: Liam decided to keep it as is (decision card). No change made.

See [[mac-packaging-cache-bin-fix]] for the unrelated prior PR in this thread.
