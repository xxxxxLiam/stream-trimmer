# Brief: Final Cut — audit run 4, area D

Findings: `docs/audit/run-4/areas/area-d.md` (scripts `run-4/scripts/D/`, proof `run-4/proof/D/`). D3-1 fixed; output DTD-valid. PRs into `rebuild/canvas` with `[skip release]`; R1 merges once full `npm run check` passes on the merged tree. Negative control per fix; reply to "Planning: Full functional audit" with the PR link.

## For "Renderer: Export and History"
1. **D4-1 (minor)** a long Event name makes different clips write the same `.fcpxml` name; the later cut overwrites the earlier one (`fcpxmlFilename` cuts to 80 characters; `writeFcpxml` has no uniqueness check; 3 cuts left 1 file). Keep the clip name in the truncated part and de-duplicate like clip files (" 2").

## For "Renderer: Start, Settings and Help"
2. **D4-2 (minor, rest of D3-2)** any stored legacy numeric rate (25, 29.97…) still overrides the video while the page says "Frame rate follows the video". Migrate every stored numeric fps to "source" unless the kind is custom (not just "30").
3. **D4-3 (minor)** re-uploading the same grade at a new size or rate does nothing and says nothing when the look already has a size. Update the look's format and say "Updated".
4. **D4-4 (polish, rest of D3-3)** the Layout preview says "3 Sept 2026" where the file says "3 Sep 2026": use the same date formatter.
