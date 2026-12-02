### A-17  Probe wording for expired or rotated sessions is wrong or missing
- **Severity**: minor
- **Status**: likely (no UI currently shows the probe: see A-14; the text is what the engine returns)
- **Steps**: with a cookie imported, script the stub's stderr and POST `/api/auth/youtube/status {"browser":"app"}`. (`s14-choose-probe.cjs`)
- **Expected**: authProbeMessage: an ended session says "Your saved YouTube sign-in has expired. Sign in again".
- **Actual**: "Sign in to confirm you're not a bot" (the usual wording for a dead or missing session) is classified `rate_limited`, with the message "re-importing cookies won't help". "The provided YouTube account cookies are no longer valid ... rotated" comes back `inconclusive` with no message. No cookie at all returns `signed_out` correctly; HTTP 429 and "Video unavailable" return the right states. Real YouTube output **unverified (needs real network)**; these strings are my copies of real yt-dlp messages.
- **Proof**: `/mnt/project-files/audit/run-1/proof/A/s14-choose-probe.txt`.
- **Suspected file**: `src/main/features/engine/utils/youtubeAuth.ts` (`classifyYouTubeAuthOutput`).

## Unverified (needs real network, a Mac or Windows, or a real desktop)

- Real YouTube: info, transcripts, media, and whether an imported cookies.txt really yields 1080p, expiry warnings against a real session.
- A real drag of a file from the desktop onto the window outside the drop zone. There is no `will-navigate` guard and only the sign-in drop zone calls `preventDefault`; Electron then normally navigates the window to the file. A synthetic CDP file drop did not navigate here (`s13-keys-drop.cjs`), so I could not show or rule it out. Likely minor; needs a real desktop to settle.
- The native folder and file pickers (replaced in-process), the desktop notification when the queue finishes (toggle persistence proven, delivery not), auto-update install.
- Final Cut library and event behaviour (helper D). Only visibility was checked: the group shows for the active campaign when Final Cut is the destination, hides otherwise, and is absent when another campaign is opened through Settings, Campaigns, Edit (`s15-fcp-visibility.cjs`); helper D should judge whether that matches "per campaign".
- Windows and macOS path forms for the folder chip (`folderChipLabel` is unit-tested only).

## Passed (proved in the running app)

- Cold start: typed, Paste button, Ctrl V (also with focus elsewhere) and the copied-link offer open the right video; shorts, youtu.be, `&t=`, playlist parameter stripped, m.youtube.com, no scheme and trailing newline all normalise correctly.
- Campaign wizard validation: blank, duplicate (case and space insensitive) refused with a plain sentence; Back, "Not now" and Esc leave nothing created; unicode, RTL, HTML and path-like names are stored and displayed safely.
- Switching campaign mid-cut keeps the clip, its used range and its file with the campaign it started under; the other campaign is unaffected.
- Quota arithmetic: day boundary respected at load (23:59 yesterday excluded, 00:01 today counted, no-timestamp entries never count), chip, menu and end card agree, quota stepper stops at 1 and 99, "Done for today" shows at met quota with nothing waiting.
- Delete campaign: active falls back to the next campaign with folder and quota following; deleting the last returns to the first-run prompt.
- Settings: only Campaigns, Clips folder, Tell me when the queue finishes and Update automatically (no Editor, quality or crash rows); switches persist; Esc closes; extra seconds 0/1/2 persist per campaign; Languages block hidden without dubs; Final Cut group shows and hides with the destination.
- Old-shape and garbage `settings.json` (id-and-name-only campaigns, wrong types, duplicate ids, negative and huge quotas, dead active id, old crash and editor keys) boot with no page errors and sane defaults.
- Cookies check rules: valid, HttpOnly (`#HttpOnly_`), session cookies, CRLF and a 4 MB file are accepted; expired, signed-out, wrong-site, look-alike domain, JSON, empty, garbage, space-separated and binary files are refused with reason and fix; the cookie file is written with mode 600; a cancelled picker does nothing.
