# Run 3 action plan

Majors first, then by owner. Steps and proof are in `areas/<X>.md` and `verify/<X>.md`; the fix text in each brief is authoritative. Status: [fix-status.md](fix-status.md).

## Blockers
None.

## Major (all confirmed and merged)
| Root cause | IDs | Fix | Brief | Status |
|---|---|---|---|---|
| Failed cut kept in one slot, cleared by the next clip | C3-3 (+C3-2) | Keep the failed range as a waiting moment | briefs/renderer-export-history.md §1 | merged #167 |
| Old looks have no format; re-upload deduped | D3-1 | Re-upload fills the format; no false size claim | briefs/renderer-start-settings-finalcut.md §1 | merged #166 |
| Legacy fps "30" overrides Same as video | D3-2 | Migrate legacy fps to "source" | same §2 | merged #166 |

## Minor and polish (by owner)
- **Start, Settings and Help:** D3-3, D3-4 (Final Cut brief); F3-1..F3-7, E3-1, E3-4 (Help brief); A3-1..A3-6 (campaigns brief). Open.
- **Preview and timeline:** B3-1, B3-2, B3-3, V18-T-6 rest, V18-T-9 rest, B2-9. Open.
- **Export and History:** C3-1, C3-2, C3-4, C3-5 merged #167.
- **Engine: Updates and sign-in:** E3-3 merged #165; E3-2 withdrawn (not a bug, test added).
- **Website:** G3-3, G3-4 merged #160 (stream-trimmer); G3-1 clipr PR 8 (Liam merges); G3-2 needs a v19 hero capture from Liam.

## Needs Liam (not a code fix)
- Merge clipr PR 8 (What's new) and send a v19 timeline screenshot for the hero (G3-2).
- G2-6 gradient exception on the site: keep or flatten.
- Mac checks: the "For Liam's Mac" list in `areas/D.md` (Project Properties size and rate per Timeline choice; layouts; a look).
- D3-4: decisions-current.md:63 says Premiere and Resolve get the same layouts as bins, but nothing writes layouts for them yet, so it is feature work (Engine writes the bins, then the Layout row), not an audit fix. Logged with Planning; Final Cut stays first.

## Carry into run 4
The "Not covered in run 3" list in report.md; re-run every item at streak 1 that run 3 marked "not re-run". Items at streak 2 are re-tested once more in run 4; those confirmed then reach 3 and are skipped from run 5. See `../streaks.md`.
