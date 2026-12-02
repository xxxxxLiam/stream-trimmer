## Findings

### A4-1  First run: the Clip shortcut does nothing while the first-use tip is showing, and the tip moves on as if it had worked
- **Severity**: major
- **Status**: confirmed (regression since run 3; n1 passed in run 3, fails now)
- **Steps**: 1. Cold start on a clean HOME (`run-4/scripts/A/u8b-tip-blocks-clip.cjs`). 2. Paste a video link, type a campaign name, Enter. 3. Tip "1 of 3: Press I where the clip should start": press I. 4. Tip 2: press O. 5. Tip 3 "Clip saves it as its own file": press Ctrl+Enter.
- **Expected**: the tips teach I, O, Clip; the third step makes the clip (icp.md: first-run clipper should land a clip fast). Run 3's n1 made the first clip this way.
- **Actual**: no download, no file, count stays "0 of 3 today", no message; the tip advances to "Moments you keep for later..." as if the press worked. Clicking the Clip button works (`Podcast Long.mp4` saved); after the tips are gone Ctrl+Enter works. Cause: Ctrl+Enter now stays quiet while any `[role="dialog"]` exists (c04d1e5, F3-1) and the Tip card is a `role="dialog"` named Tip, so the shortcut the tip asks for is blocked by the tip. n1-firstrun.cjs and u8-firstclip.cjs reproduce the same (empty tree after the first clip).
- **Proof**: `run-4/proof/A/u8b-tip-blocks-clip.txt`, `u8b-tip-blocks.png`, `u8-after-create.png`
- **Suspected file**: `src/renderer/src/features/player/hooks/useClipController.ts:71` with `src/renderer/src/shared/utils/dialogOpen.ts:7` (the Tip card should not count as a dialog that blocks, or Ctrl+Enter should be allowed from it)

### A4-2  A leading dot slips past the reserved-name check: ".con" becomes the folder "con"
- **Severity**: minor
- **Status**: likely (rule proven by test; folder creation on Windows needs Windows)
- **Steps**: 1. Run `npx tsx --test run-4/scripts/A/u2-names.test.ts`, or New campaign named ".con" (also "..nul"). 2. Clip.
- **Expected**: refused like "CON" (A3-5 fix): the folder Clipr makes must not be a Windows device name.
- **Actual**: `isWindowsReservedName(".con")` is false (it checks the part before the first dot, here empty), yet `folderNameOf` strips leading dots, so the folder is "con". The form accepted ".con" (u2-names-ui.txt).
- **Proof**: `run-4/proof/A/u2-names-test.txt`, `u2-names-ui.txt`
- **Suspected file**: `src/renderer/src/shared/utils/campaigns.ts:182` (`isWindowsReservedName`; test `folderNameOf(name)` rather than the raw name)

### A4-3  Look-alike campaign names pass the duplicate check and share or confuse folders
- **Severity**: minor
- **Status**: confirmed for acceptance; shared folder on macOS is likely (not run on a Mac)
- **Steps**: 1. Create "Café" typed as one character (NFC). 2. Create "Café" typed with a combining accent (NFD, as a Mac keyboard or paste can produce). 3. Create "Acme" and "Acme" plus a zero-width space.
- **Expected**: refused as "Another campaign already has that name" (A2-4 rule: two campaigns must not mix clips in one folder).
- **Actual**: all accepted, two rows that read identically. macOS treats NFC and NFD as one folder name, so their clips would mix and counts would be wrong in the row labels; the zero-width twin is a second "Acme" the clipper cannot tell apart.
- **Proof**: `run-4/proof/A/u2-names-ui.txt` (Café x2, `Acme​` created), `u2-names-test.txt` (NFC/NFD test fails)
- **Suspected file**: `src/renderer/src/shared/utils/campaigns.ts:174` (compare `name.trim().normalize("NFC")` with zero-width characters removed, lower-cased)

### A4-4  Ctrl+Enter with no campaign says nothing
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. `run-4/scripts/A/u5-delete.cjs`: delete every campaign with a video open. 2. Mark In and Out, press Ctrl+Enter.
- **Expected**: one sentence and a way forward ("Make a campaign first", opening the form), like other refusals.
- **Actual**: no toast, no form, no change (toasts empty after 2.5 s). The only hint is "Create a campaign to keep moments for it." in the Export panel.
- **Proof**: `run-4/proof/A/u5-delete.txt`
- **Suspected file**: `src/renderer/src/features/player/hooks/useClipController.ts:71`

### A4-5  The reserved-name refusal blocks ordinary client names that end in a dot ("Dr. Pepper Inc.") with a Windows message on every platform
- **Severity**: polish
- **Status**: confirmed
- **Steps**: New campaign "Dr. Pepper Inc." (u2-names-ui.cjs).
- **Expected**: accepted, with the folder made as "Dr. Pepper Inc" (the way "/" and ":" are mapped to "-"), or at least a refusal that says why on this machine.
- **Actual**: refused with "Windows can't use that name for a folder. Add a word after it, and leave off a final dot." on macOS as well; a clipper working for "... Inc." must rename the client.
- **Proof**: `run-4/proof/A/u2-names-ui.txt`
- **Suspected file**: `src/renderer/src/shared/utils/campaigns.ts:182`

## Unverified (needs real network/Mac/Windows)
Real YouTube sweep and rejection strings; real browser profiles; native Open/Change dialogs and what `shell.showItemInFolder` does for a missing path on Windows (A3-2, still called with the missing path); Windows reserved-name folder creation (A4-2, A3-5); macOS NFC/NFD folder merge (A4-3); "Documents/Clipr backups" on real Documents folders; update install; the A-8 end-card effect on a layout where Export or Videos is closed (not exercised).

## Passed
Run 3 fixes A3-1, A3-2, A3-3 and A3-4 hold; A3-5 and A3-6 are partly fixed. Start fresh (one backup per answer, never overwritten, clips untouched, no loop, focus kept, keys blocked behind it). Settings drawer keyboard (focus trap, return focus, nested view). Campaign form (empty, 60-char limit, case duplicates, reserved names in the form and the rename field). Quota 1 to 99 and "Done for today" across campaigns, rename keeps folder and count, length rule is advisory with a plain "15 s under ..." line and never blocks, midnight rollover, signed-out/in/rejected quality cycle and Retry, cookie refusals, old-shape and hostile settings.json, delete arming and delete-to-empty (clip file survives), no folders made until the first clip, 0 page errors in every completed run.
