# Plan: YouTube auto-dub (dubbed audio tracks)

Status: FINAL, revised 2026-11-24. Audio languages now live in the export footer sentence (Liam picked footer A), not the Clip arrow menu: see [export-footer-plan.md](export-footer-plan.md). Everything else in the final decision below stands.

## What auto-dub exposes
- A dubbed YouTube video carries several audio tracks: the original, plus dubbed ones (auto-dubbed by YouTube or uploaded by the creator), sometimes an audio-description track.
- yt-dlp (checked in 2026.11.23 source, `extractor/youtube/_video.py`) lists each track as its own audio format, with a `language` code and a note such as "Spanish (dubbed-auto)" or "English (original) (default)". It ranks the original first, so Clipr's current ladder (`bestvideo+bestaudio`, server/index.ts:1661) already downloads the original.
- Picking a dub is one filter on the audio part, e.g. `bestaudio[language=es]`, and section download works the same way. The video picture is identical across tracks.
- Captions don't follow the dub: the transcript stays in the original language (a translated caption track may exist). So in a dubbed clip, the transcript, word snapping and suggested names still use the original words.
- The preview is the YouTube embed (src/components/PreviewPanel.tsx). Its API cannot switch audio tracks, so Clipr can't play a chosen dub in the preview. The user can only use the embed's own gear menu, where YouTube offers it.
- Past ask: a parked Lovable plan (2026-09-08) already lists a "multi-language / auto-dub audio track feature" Liam asked for.

## What a clipper would use it for

DECIDED (Liam, card, 2026-11-24): **clips in other languages**, meaning the same moment downloaded with a dubbed track for a campaign's foreign-language pages. Options considered:
- Clip in another language: the same moment downloaded with the Spanish, Portuguese or Hindi track, for a campaign's foreign-language pages. One moment becomes several clips.
- Understand a foreign-language source: watch a non-English podcast with an English dub to find moments, and download the original audio.
- Check a dub: hear what the dub sounds like before using it. This is limited by the embed preview, see above.

## Panel (SUPERSEDED by the final decision below)

What the panel holds (for Design):
- A list of the video's audio tracks: Original first, ticked by default, then each dub with its language and an "auto-dubbed" or "creator dub" tag as yt-dlp reports it.
- A tick per track. Clip makes one clip per ticked track, from the same range, so one moment becomes several language versions.
- The ticks are remembered per campaign, so a Spanish page's campaign keeps Spanish ticked.
- Closed by default like Transcript and Markers. Its toggle shows a quiet count ("Audio 4") when the video has dubs, and the panel says "This video has no dubbed audio" when it has none.
- Each language version shows as its own row in Clips. DECIDED (Liam, card, 2026-11-24): versions sit in the same campaign folder with the language code on the end ("Honest Version", "Honest Version ES", "Honest Version PT"), and editor project names match.
- The preview can't play dubs (embed limit, see above). The panel says so in one plain line rather than offering a play button.

Considered and not chosen:
- Settings rule (CLAUDE.md): things set once a session go in the footer or settings, not the loop. A language per campaign is set once, which argues for a per-campaign default plus a small audio-language control on the Clip menu or the clip row, shown only when a video has dubs.
- A full panel earns its place only if a clipper makes several language versions of each clip, for example a list of tracks with a tick per language, and "Clip in 3 languages".

## Build cost
- Engine, small: read the track list from the info yt-dlp already fetches, return it with the video, accept a language on download and section download, and handle videos with no dubs. Tests: the original is the default; a chosen language reaches the format filter; a missing language falls back to the original with a plain message.
- Renderer: a control is small. A panel with multi-language clipping is medium (one clip row per language, names like "Honest Version ES").
- Preview of dubs: not possible through the embed API. Playing a dub would mean a local preview player, which is large and out of scope now.

## Revision 2: Liam's questions (2026-11-24)

### Can the preview play the dubbed track?
- Partly. YouTube's own player shows an "Audio track" choice in its gear menu on videos with dubs. The preview is that player embedded in Clipr, so the user can most likely pick a dub there and hear it. Not verified against real YouTube from a cloud session, and an embed may show fewer menu items than youtube.com.
- What Clipr can't do is drive it. YouTube's documented embed API (used in src/hooks/useYouTubePlayer.ts) has no call to list, read or switch audio tracks. So Clipr can't switch the preview when you tick a language, and it can't tell which track you're hearing.
- So "both" works like this: listen in a dub through the preview's own gear menu, and choose the export language in Clipr. The two aren't linked. A linked version would need Clipr's own player (large, out of scope now).

### Left (input) or right (output)?
- Choosing the language a clip downloads with is an output setting, so it belongs on the right, next to the clips it produces. Listening in a dub is a working aid, and the preview's gear menu already covers it, so it needs no left-side control.
- Tim Gabe: place things by role, consistently, so people build a mental map of where things live (TG-0060). Show a feature in the context where it helps, not as its own destination (TG-0361). Fewer surfaces mean fewer choices (TG-0296). Show secondary controls only when they matter (TG-0303).

### Rename Clips to Export?
- Recommended, if the panel now holds output settings as well as the made clips. Editors know "Export" from Premiere and CapCut (ICP: familiar to editors; Resolve calls it Deliver). It also tells first-time users what the right side is for.
- Knock-ons: the Clip button keeps its name (it makes the clip); the panel toggle in the top bar becomes "Export"; tips and the Keyboard board use the new name.

### Does it need its own panel?
- Recommended: no. A small "Audio" row at the top of the right panel, shown only when the video has dubs: language chips to tick (Original ticked by default), remembered per campaign. Each ticked language still makes its own clip row, named "Honest Version ES". When the video has no dubs, the row isn't there at all.
- A separate panel would make sense only if there were more per-track controls than ticks, and there aren't.

### Three placements for Design to draw, in the full layout
- **A (recommended): Audio row inside the right panel, renamed Export.** Chips above the clip list, only on videos with dubs.
- **B: its own Audio panel** (Liam's provisional pick). It's a closable panel with a count on its toggle.
- **C: in the Clip split menu only.** "Clip in: Original, ES, PT" ticks inside the Clip menu, with nothing on the panels.

## FINAL decision (Liam, 2026-11-24): option C, in the Clip arrow menu (placement SUPERSEDED: the Languages control moved to the export footer's Audio button; ticks, naming, per-campaign memory and the one-clip-per-language rule are unchanged)
- The Clip split button's arrow menu gets one row, "Languages: Original + 1", shown only when the video has dubs.
- That row opens a second menu with a tick per track (Original ticked by default) and a line that says what will happen, for example "Makes 2 clips: Honest Version, Honest Version ES".
- The arrow shows a count of the extra languages while more than Original is ticked, so it's visible without opening the menu.
- Ticks are remembered per campaign.
- Each ticked language makes its own clip, in the same campaign folder, with the language code on the end ("Honest Version ES"). Editor project names match.
- No Audio panel. (Update, Liam 2026-11-24: the right panel is now called Export, with tabs Export | History; the things made are still called clips. See workspace-decisions.md.)
- Listening in a dub stays with the preview's own gear menu (not linked to the ticks, see Revision 2).
- Build note: the full menu is about 500 px tall. It must stay inside the window: open upward or sideways when there isn't room below, and with no visible scrollbar. If the window is too small, the second menu must still be reachable by keyboard (arrows, Enter, Esc).
- Cost: Engine small (track list and language on download). Renderer small to medium (menu row, submenu, count, per-campaign memory, one clip row per language).
- Tests: no Languages row on a video without dubs; Original ticked by default; ticking ES makes two clips with the right names; the ticks come back for the same campaign; the menu stays inside a small window.

## Revision 3 (Liam, 2026-11-24): moved to the export footer
- The Languages row leaves the Clip arrow menu. Audio is now the [Original + ES] button in the footer sentence "Makes 2 clips [MP4] [1080p] [Original + ES] to [~/Clips/Acme]", which is shown only when the video has dubs and opens the ticks upward.
- The count on the Clip arrow is dropped; "Makes N clips" in the footer says it instead.
- The about 500px menu-height note no longer applies to the Clip menu; the footer's ticks list opens upward and must still fit in the window.
