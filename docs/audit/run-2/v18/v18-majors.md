# v18-majors: run 2 majors re-run on v18.0.0 (fbc1499)
Scripts: run-2/v18/scripts/v18-majors/ (vc1-vc9, vm2-retry, vm-b22, vb-1-back, vm-d23, vm-d24, vm-a21, vc5, vm-f16). Proof: run-2/v18/proof/v18-majors/. Stub yt-dlp, not verified against real YouTube.

| ID | Verdict | Proof |
|---|---|---|
| A2-1 | partly fixed | pill and "at 360p" return after the rejection, retry goes out and the clip is made (360p, auth none). Row still says "YouTube stopped the download." + Retry (no expired-session sentence, no Sign in button on the row). proof/A/vm-a21.txt, session-ended-ui.png |
| B2-1 | fixed | Back goes to the open video (Founder story), twice, no stray tabs/"New tab" rows |
| B2-2 | fixed | joined 7:00+5:30: Clip dimmed, "Clips can be up to 10 minutes. This one is 12:30.", Ctrl+Enter makes nothing |
| C2-1 | fixed | Ctrl+B banks 1200-1245; Add a moment banks it (no on-screen confirmation text; Add a moment after Ctrl+B renames the same moment "Podcast Long 2" instead of adding a second) |
| C2-2 | fixed (design changed) | offline: row "No connection. It picks up where it stopped...", online event resumes and cuts (file+History); 403: Retry cuts the range. After 3 offline fails "No internet connection." + Retry |
| C2-3 | fixed | Save for later banks {1200,1245} |
| C2-4 | fixed | Undo returns b1 to banked, waiting count 2, both languages |
| D2-3 | fixed | In editor on a Nova row while Acme active rewrites Nova/Nova event Q3 Town.fcpxml, Nova library |
| D2-4 | fixed | stuck case migrates, project has adjust-transform scale 1.2 |
| C-8 | fixed | offline waits then "No internet connection."; 403/bot/removed each have their own sentence |
| F-16 | still broken (polish) | updater:status downloading draws no pill; the renderer never subscribes (preload/index.ts:142 only) |
| V18-M-1 minor | new | private video reads "Only members of this channel can download it." (clipFailure.ts:28,36: engine sentence "private or members-only" matches MEMBERS) |
