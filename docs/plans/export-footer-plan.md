# Plan: export footer sentence

Status: revised 2026-11-24. Format and quality were removed from the footer by Liam's pick (Design log). The per-campaign format and quality card is withdrawn. Renderer builds it after the restructure; Engine adds the audio-language parameter.

## What it is
In the middle of the existing bottom bar, between the tools and the zoom slider, with no extra row, sits one sentence that says what the next Clip will make:

> Makes 2 clips [Original + ES] to [~/Clips/Acme]

With no dubs: "Makes 1 clip to [~/Clips/Acme]".

Each value in brackets is a slim 28px button (radius 8, raised fill, hairline, 12px text, chevron). Clicking one opens its choices upward, because the footer sits at the bottom of the window.

## Each value
- **Count ("Makes N clips")**: plain text, not a button. N is the number of ticked languages (a joined clip still counts as one clip per language). With one language it reads "Makes 1 clip".
- **Format and quality: removed from the footer** (Liam, 2026-11-24). Clipr always makes MP4 at 1080p, or the highest the video has below that (Design log, "Footer revised"), using the existing height ladder, with no choice on screen. Settings has no quality row either. MP3 is no longer offered anywhere in the workspace; if it's wanted later, it comes back as a Settings row, not in the footer.
- **Audio**: shown only when the video has dubs. It opens ticks: Original (with its language) first and ticked by default, then each dub with its tag (Auto-dubbed / Creator dub). Label: "Original", "Original + ES", or "3 languages" for more than two. Each ticked language makes its own clip, "Honest Version ES", in the same folder. Ticks are remembered per campaign. With no dubs the button isn't there, and the sentence closes up.
- **Folder**: the campaign's folder, shortened from the left with an ellipsis and the full path on hover ("~/Clips/Acme"). It opens a folder picker. Changing it here changes the campaign's folder, which is the same setting as in Settings > Campaigns.

## Rules
- The sentence always tells the truth about the next Clip. Any change in the Clip arrow menu (where clips go: folder or an editor) or in Settings shows up here at once.
- If the destination is an editor ("Clip and open in CapCut"), the folder button still shows where the file is saved.
- Narrow windows: values shorten first (the path, then "Original + ES" becomes "2 languages"), then "Makes 2 clips" becomes "2 clips". The buttons never wrap or scroll.
- Keyboard: Tab reaches each button. Enter or Space opens it, the arrows move, Enter picks, and Esc closes. Every value is reachable without a mouse.
- Tokens only: fg for the values, fg-dim for "Makes", "to" and the count, and disabled for a button with nothing to choose.

## Changes to earlier plans
- The Languages row leaves the Clip arrow menu; audio lives here now ([auto-dub-plan.md](auto-dub-plan.md)).
- The old footer readout ("format/quality, Clips folder, Data folder", src/components/shell/AppFooter.tsx) is replaced by this sentence. The Data folder moves to Settings.

## Build cost
- Renderer: small (sentence, two menu buttons, shortening rules, keyboard).
- Engine: small (the audio-language parameter from the auto-dub plan; format and quality already exist).
- Tests: no Audio button on a video without dubs; ticking ES says "Makes 2 clips" and makes two files with the right names; changing the folder here changes the campaign's folder; the sentence updates when the Clip menu destination changes; the download asks for MP4 at 1080p and steps down when the video has no 1080p.
