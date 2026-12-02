# Verify D3-1 and D3-2 (verifier, worktree verify3-D at aaa7abc)

Own script: `scripts/verify-D/v.cjs` (+ lib.cjs, mk.mts). Real app, real ffmpeg, stub yt-dlp, source video 640x360 at 25 fps. Output: `proof/verify-D/run-output.txt`, the five written .fcpxml files and screenshots in `proof/verify-D/`.

| ID | Verdict | Severity | Root cause |
|---|---|---|---|
| D3-1 | CONFIRMED | major | `src/renderer/src/shared/utils/fcpLooks.ts:87` (`sameLook` ignores `format`, used at :97-98); line shown by `FinalCutTimeline.tsx:36`; fallback `fcpxml.ts:~650` `resolveTimeline` |
| D3-2 | CONFIRMED | major | `src/renderer/src/shared/utils/fcpxml.ts:150-155` `normalizeTimeline` keeps stored fps "30"; `resolveTimeline` ~:645 uses it over the video; no mounted control resets fps (`FinalCutTimeline.tsx:96` passes it through) |

## D3-1 proof
Seed: look saved with no `format`, Acme points at it, kind look.
- Page: "The size and frame rate of Acme grade." Cut: 1080x1920 frameDuration=1/30s (vertical, not the look).
- Upload the same grade exported 3840x2160 23.976: looks list stays `[["Acme grade",null]]`, no message. Cut: still 1080x1920 1/30s.
- No look, Delete, upload again: look gets `{3840,2160,23.976}`, page "3840 x 2160 · 23.976p, from Look 4K 23.976.", cut 3840x2160 frameDuration=1001/24000s.
Final Cut therefore gets the wrong project format; the only fix (No look, Delete, re-upload) is not signposted. Major holds.

## D3-2 proof
Seed: editorHandoff fps "30" (old default).
- Page says "Frame rate follows the video." Vertical cut of the 25 fps video: 1080x1920 frameDuration=1/30s.
- Same as video (page: "The video's own size and frame rate."): 640x360 frameDuration=1/30s. Stored after the click: `{"kind":"source",...,"fps":"30"}`; the radio only changes kind.
Wrong format, no UI to fix. Scope note: affects only installs whose stored value is "30" (or another number); fresh installs default to "source" (`fcpxml.ts:68`) and are fine. Still major for those users. Minimal fix: treat the legacy stored default "30" as "source", or have the radios write fps "source".
