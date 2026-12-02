# Clean up Clipr's duplicate campaigns and export history

Removes the "Dr. Shadi 101" and "Abu Lahia 101" campaigns, clears the history of
past exports, and keeps everything else (Abu Lahia, Safina Society, their banks,
your folders, sign-in, exported clip files). Not verified against your real
data, only against a made-up settings file.

Where Clipr keeps its data (one file, settings.json):
- Mac: ~/Library/Application Support/Clipr
- Windows: %APPDATA%\Clipr

## Steps

1. Quit Clipr fully (Mac: Cmd+Q. Windows: right-click the tray icon, Quit).
2. Save `clipr-cleanup.cjs` somewhere easy, e.g. your Desktop.
3. Open Terminal (Mac) or PowerShell (Windows) and run the PREVIEW. It changes nothing.
   - Mac:
     `ELECTRON_RUN_AS_NODE=1 /Applications/Clipr.app/Contents/MacOS/Clipr ~/Desktop/clipr-cleanup.cjs`
   - Windows (PowerShell):
     `$env:ELECTRON_RUN_AS_NODE=1; & "$env:LOCALAPPDATA\Programs\Clipr\Clipr.exe" "$HOME\Desktop\clipr-cleanup.cjs"`
   (If you have Node installed you can use `node clipr-cleanup.cjs` instead.)
4. Read the list. It shows every campaign with its bank clip count, and what will go.
5. If it looks right, run the same command again with `--apply` on the end.
   A backup folder (Clipr-backup-<time>) is made next to the data folder first.
6. Open Clipr.

## Good to know
- "Dr. Shadi 101" is only deleted if a campaign called "Dr. Shadi" also exists.
  If you only have the 101 one, the script skips it and says so, so you never lose
  your only copy. Add `--allow-sole` to override.
- Deleting a campaign also deletes the clips banked under that campaign, same as
  deleting it inside Clipr. The preview shows how many. Kept campaigns' banks are untouched.
- To undo: quit Clipr and copy the files from the backup folder back into the data folder.
- If the Windows path is wrong, right-click your Clipr shortcut > Open file location.
