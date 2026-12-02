# Late decisions (Liam, 24 Nov, 20:13 to 21:10 SAST): binding for the rebuild
These came after the canvas snapshot, so the boards don't show them yet. Each is APPROVED in docs/plans/workspace-decisions/index.md (from "## Sign-in ask placement" to the end); read the entry for exact wording, and see its sheet in /mnt/project-files/design/options/ for the look. Build them with the Foundation tokens and shared components. Parity isn't required for these (they have no board); attach a screenshot instead.

| Decision | Who builds it |
|---|---|
| Sign-in: footer gains "at 360p" (error red) and an Ice pill "Sign in for 1080p" only when no browser sign-in works | R2 (footer); Engine brief 2 (the signal) |
| "Sign in for 1080p" opens the Help sidebar page: honest line, three steps, drop zone "Drop cookies.txt, or choose a file"; wrong-file sentences under the drop zone | R3 (Help page); Engine brief 2 (cookie check and reasons) |
| Setup checklist retired | R1: **delete** `SetupChecklist`, don't restyle it |
| Empty panels: one dim centred sentence with its key (Markers, Export, History wording in the log) | R5 Markers, R6 Export and History |
| Opening a video: "Opening…" row with the Preparing line at the top of Videos; preview title plus "Opening the video… the transcript follows."; lanes empty, times as dashes | R5 (row), R4 (preview and lanes) |
| Failed clip, disk full, can't download: said on the clip's own Export row, with the exact wording, Retry / Change folder / Show video in browser / Save for later, and Copy details after a second failure. Key R retries the selected failed clip | R6; Engine brief 2 (silent tool update plus one retry) |
| App update ready: "Restart to update" pill (Ice outline) in the top bar, left of Panels / Help / Settings; installs on quit; never restarts while a clip is being made. On the unsigned Mac build the pill reads "Get version <x>" and opens the installer download (Liam, card, 21:25 SAST) | R2 (pill); Engine brief 2 (updater) |
| Editor never asked anywhere; only picked in the Clip arrow menu (sticky, no default) | R4 |
| First clip: dim hint on the empty Source lane, "Drag on the timeline, or press I and O, to pick the part you want. Then Clip."; Clip dimmed until a part is picked; no campaign chip or "N of M today" before a campaign exists; footer "Makes 1 clip to Downloads/Clipr" | R4 (hint, Clip), R2 (chip, footer) |
| Copy: icon-only Copy button beside the Transcript search, with a menu of Whole transcript / This clip's words / Source link / Symbols and phrases ›; "Copied" for 2 s in place | R5; replaces `CopyBlocks` (delete it) |
| Symbols and phrases: its own small always-on-top window (~396px), tabs Symbols / Honorifics / Phrases, click to copy | R5 (window content, replaces `SymbolPalette`); Engine brief 2 (the window) |
| Channel data: a 440px right sidebar opened by pasting a channel link or from the Videos ··· menu; the run shows as one row at the top of Videos | R3 (sidebar), R5 (run row); replaces `ChannelExportPanel` and `DestinationSelector` (delete them). Keep the owner gate in code |
| Keys: R retry, ⌘B / Ctrl B save for later (bare B does nothing), M drops a flag only, N Trim next flag, ⌘R unused | R4, R5 and R6, each for its own panel |
| Paste: what's pasted decides. A video link opens it; rows with times open Import moments; a channel link opens Channel data. Esc backs out of Import | R2 (one global paste handler), routing to R3's Import and Channel data |

R1's restyle list (common rules, section 5) is now only: `LookEditor`, the `EditorHandoff` settings UI, `CampaignWizard` and `CampaignStart`. `YouTubeConnectModal`, `YouTubeStatusChip` and `UpdateStatus` are replaced by the items above; delete them in the PR that replaces them.
