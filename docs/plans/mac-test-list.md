# Liam's Mac test list (cannot be checked from cloud sessions)

Add items here when something needs a real Mac, Final Cut or YouTube.

## Add to Final Cut (History, B-roll / SFX / Music locations), canvas 12e9654
- Make two clips with a location active (Clip saves to "Clipr B-roll", no editor project).
- History: open a location clip's ⋯ and choose "Add to Final Cut". The picker must open in the folder of the last library used; pick an existing .fcpbundle.
- Final Cut opens with an "Assets" event holding the clip, in a keyword collection named after the location. The file is referenced in place (nothing copied into the library).
- The row says "In Final Cut" (Ice check) for 2 seconds, then goes quiet; its ⋯ item is greyed.
- Repeat on the same clip with the same library: skipped, no duplicate in the event. Try a different library: it is added there.
- History panel ⋯ → "Select clips": tick two or three, press the Ice "Add to Final Cut N" bar.
- Not shown on a Windows build, or on a Mac without Final Cut.

## Captions into Final Cut (29 Nov, docs/plans/transcript-captions-plan.md)
- With captions on and Glow Caption uploaded as the style, clip a moment, then Add to Final Cut. In the project, captions appear above the clip in your Glow look, in a Subtitles role, back to back, at about 3 words and 16 characters, and in time with the speech.
- Timeline zoom (29 Nov): a small pinch is a small zoom, ± steps feel even and ease, Cmd +/− zoom the timeline not the app. Tune pinch rate if needed.
- Captions settings: choose a real Final Cut export with one caption; "Found:" names the template and font; the chips change as Characters and Words change.
- Written into projects (stream-trimmer #336, landed 29 Nov): the above "In the project, captions appear..." line is the real check now — nothing left pending on Engine's side.

## PO-token provider without `canvas` (storage-efficiency-plan.md item 3b)
- `resources/pot-provider/node_modules/canvas` (a native, optional peer of jsdom) is ~24MB and bgutil's own code never requires it; only remove it from `tools:refresh-pot`'s output if a real Mac run confirms a PO token still mints without it.
- Run `POT_PROVIDER_LICENSE_ACK=1 npm run tools:refresh-pot` with `resources/pot-provider/node_modules/canvas` deleted (or temporarily excluded) afterwards, then clip a video that needs a GVS PO token (age-restricted or a format that falls back to 360p without one). If it still mints a token and downloads above 360p, canvas can be dropped for good; if it fails, keep it and note why here.
