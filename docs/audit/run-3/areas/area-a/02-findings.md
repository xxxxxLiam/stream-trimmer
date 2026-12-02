## Findings

### A3-1  After closing the New campaign form, the first click on the campaign chip does nothing
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Run `run-3/scripts/A/x2-menu-after-refusal.cjs` (one seeded campaign). 2. Click the campaign chip, choose "+ New campaign". 3. Press Esc (or press Cancel). 4. Click the chip once.
- **Expected**: the campaign menu opens (it did the first time).
- **Actual**: nothing opens (`aria-expanded` false, no menu items); a second click opens it. Same after Cancel. Run 2's r2-a3 script hits the same wall as "menu has no New campaign".
- **Proof**: `run-3/proof/A/x2-menu-after-refusal.txt`, `r2-a3.txt` ("MENU ITEMS:" empty)
- **Suspected file**: `src/renderer/src/features/campaigns/components/CampaignMenu.tsx:91` (form lives inside the popover; its close only clears `wizard`, the chip popover state in `CampaignChip.tsx:30` and the dismiss handler race the click)

### A3-2  "Open" on a campaign or Clips folder that is not made yet does nothing, now that nothing is made before the first clip
- **Severity**: minor
- **Status**: likely (the harness cannot show the OS file manager)
- **Steps**: 1. Fresh profile, create a campaign (no clip yet). 2. Settings, Campaigns, Acme, press "Open the Acme folder" (or "Open folder" under the Start screen folder).
- **Expected**: a folder opens, or one sentence says the folder appears with the first clip.
- **Actual**: no message, nothing on disk (`/Clipr data/Acme` and the clips folder do not exist after the click); the call is `shell.showItemInFolder` on a missing path, which does nothing useful on macOS and opens an unrelated folder on Windows. #158 moved folder creation to first save, so this is new for every first-run clipper.
- **Proof**: `run-3/proof/A/n3-length.txt` ("open folder (missing)": no alert, dir missing); n1-firstrun.txt (tree empty before a clip)
- **Suspected file**: `src/renderer/src/features/start/hooks/useStartController.ts:49`, `src/main/features/files/services/filesService.ts:158` (`showInFolder`)

### A3-3  Settings drawer: opening it by keyboard leaves focus behind it; 31 Tabs to reach the first control
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Run `n6-settings-kb.cjs` or `x3-drawer-focus.cjs`. 2. Focus the Settings button, press Enter. 3. Press Tab repeatedly. 4. Press Esc.
- **Expected**: CLAUDE.md "anything scrollable still needs a keyboard route to everything inside it": focus moves into the drawer (Close Settings first) or at worst a few Tabs away; Esc returns focus to the button that opened it.
- **Actual**: focus stays on the Settings button; Tab walks the whole page behind (panel tab, Speed, ...) and reaches "Close Settings" on the 31st press; Esc closes the drawer and puts focus on "Speed" (an arbitrary control). The Help drawer is fine (first control on the 1st Tab). Switches themselves work with Space and persist.
- **Proof**: `run-3/proof/A/x3-drawer-focus.txt`, `n6-settings-kb.txt` (steps 1 and 2)
- **Suspected file**: `src/renderer/src/shared/components/Drawer.tsx:13` (`role="dialog"` with no focus move, no return focus), `SettingsDrawer.tsx:204`

### A3-4  Start fresh dialog: focus starts on a tip button behind it and Tab leaves the dialog
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Run `n5-sf-focus.cjs` (updater profile, tips on, `CLIPR_SKIP_START_FRESH=0`). 2. Do not click; read the focused element. 3. Press Tab eight times.
- **Expected**: the dialog is `aria-modal`: focus starts on Start fresh (the recommended button) and stays inside.
- **Actual**: initial focus is "Next" on the first-use tip card that shows behind the dialog (a tip sits over a prompt about starting over), and Tab goes to the footer folder, Clip, Where clips go, Help before it reaches Start fresh and Keep. An Enter pressed straight away advances the tip, not the dialog. Shortcut keys behind it are correctly blocked (0 downloads started by i, Ctrl+Enter).
- **Proof**: `run-3/proof/A/n5-sf-focus.txt`, `n5-start-fresh-open.png`
- **Suspected file**: `src/renderer/src/features/start/components/StartFreshDialog.tsx:60` (no focus move or trap), `StartFreshPrompt.tsx` (tips are not held while it shows)

### A3-5  Windows reserved folder names are accepted as campaign names
- **Severity**: minor
- **Status**: likely (needs Windows; Linux creates the folders fine)
- **Steps**: 1. New campaign named "CON", "NUL.", "COM1" or "Acme." (trailing dot). 2. Clip.
- **Expected**: refused or mapped to a safe folder name, like "/" and ":" are.
- **Actual**: accepted; the form shows `Downloads/Clipr/CON`, `.../nul.`, `.../COM1`. On Windows those cannot be created (or a trailing dot is dropped, so "Acme." shares "Acme"'s folder, the A2-4 collision again), so the first clip fails.
- **Proof**: `run-3/proof/A/n4-interrupt.txt` (D lines)
- **Suspected file**: `src/renderer/src/shared/utils/campaigns.ts:121` (`folderNameOf`), duplicate check at `:175`

### A3-6  The scrim behind the Start fresh dialog and every centred dialog is a raw rgba
- **Severity**: polish
- **Status**: likely (read from source; scrims are named `--bg-overlay-50` etc. in `styles.css:67`)
- **Steps**: open `StartFreshDialog.tsx:64` and `CentredDialog.tsx:75`.
- **Expected**: CLAUDE.md "a component never holds a raw hex or rgba"; use `bg-overlay-50`.
- **Actual**: `style={{ background: "rgba(0,0,0,0.45)" }}` (pure black, outside the palette).
- **Proof**: `run-3/proof/A/raw-rgba-grep.txt`
- **Suspected file**: `src/renderer/src/features/start/components/StartFreshDialog.tsx:64`, `src/renderer/src/shared/components/CentredDialog.tsx:75`

Observation, not a finding: killing the app mid-clip loses the marked range and leaves no trace on relaunch (no row, no crash note under SIGKILL). Nothing is counted or corrupted, and the clipper re-marks it; noted because icp.md says "every quota has to land".

## Unverified (needs real network/Mac/Windows)
Real YouTube sweep and real cookie rejection strings; real browser profiles; native Open/Change dialogs; "Documents/Clipr backups" on a real Windows or Mac Documents folder; Windows reserved names (A3-5) and what `showItemInFolder` does on a missing path (A3-2); A2-1 retry: in `r2-a9c.cjs` step 2 the Ctrl+Enter retry logged no download request within 6 s although a later clip went out as the third file, so whether a keyboard retry after a rejected session starts a job was not isolated (the row's Retry button was not pressed); update install path.

## Passed
Run 2 fixes A2-1 to A2-7 and V18-F-1 to F-4 hold (table above). First launch on a clean machine makes no folders and the first clip creates `Downloads/Clipr/<Campaign>`. Start fresh: one backup per answer, never overwrites (`date`, `date 2`), clips untouched, data cleared and not written back after 5 s, no loop on reload or relaunch, a failed backup changes nothing (v18 run). Campaign form validation (empty, 80 chars, case-insensitive duplicates, folder collisions), quota 1 to 99, length range inputs, old-shape and hostile settings.json shapes, delete arming, midnight rollover, signed-out/in/rejected quality cycle, cookie refusals with plain sentences and mode 600, settings switches persist. 0 page errors in every run.
