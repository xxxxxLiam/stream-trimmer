# Approved-decisions audit against the ICP and Tim Gabe (read-only, 2026-11-24)

Scope: every bullet of workspace-decisions.md, flow-core-loop / campaign-day / joined-sections / first-run / handoff / bulk-bank / breaks / cross-audit decisions, first-use-tips-plan, auto-dub-plan. Nothing was edited or decided; fixes are suggestions for Liam.
Method note: mentor_vault.db has no Tim Gabe table (speakers: Hormozi, Vusi, School of Hard Knocks). TG ids are taken as the plans cite them (known glosses from the brief); I could not check any lesson's wording in the DB. Verdicts rest on the ICP text plus those glosses.
Verdict key: fits / questionable / conflicts. WS = workspace-decisions.md.

## Top 5 findings
1. Footer "[MP4] [1080p]" buttons (WS Footer A) conflict with the ICP ("no codec choices up front") and with WS Settings, which dropped quality. Two format choices appear on the main screen for a user who never asked. Drop them.
2. The workspace is heavier than a "familiar downloader" (ICP core job, TG-0385/0296/0045): a Premiere-style panel system (drag, group, resize, saved layouts), five tools, five panels, three transcript surfaces. The ICP says first-timers must feel at home. Fix the layout, keep open/close only.
3. Clip destination and editor are set in three places that can disagree: sticky Clip menu (5 destinations), footer "to [folder]", Settings > Editor and Clips folder. Flow-first-run says the editor is never asked up front. Pick one home.
4. Handoff does not match the ICP: ICP says Mac and Windows equal and four editors equal (incl. Resolve). Flow-handoff is macOS-only, three editors, Windows "Later, unverified", Resolve has no flow. Add vertical 9:16 default also touches the ICP "reframing out of scope".
5. Stale or contradictory log entries will mislead a build: Undo 6 s vs 8 s, Clip|Video tab vs no tab, "Clips" vs "Export", "Play joined" button vs selection playback, "Cut all markers" kept in flow-core-loop but removed in WS, end-of-day summary kept in flow-campaign-day but dropped in WS, crash-report toggle in Settings vs "nothing is sent unless pressed". Needs one reconciliation pass.

## 1. Workspace screen (WS), bullet by bullet
Lesson glosses: 0385 reveal only when needed; 0397 remove decision points; 0367 fewer choices, better default; 0296 Hick; 0045 subtract; 0381 say what is happening; 0380 warn about costly mistakes; 0392 undo.

Layout and panels
- Resolve-style layout, preview centre, Bank left, output right, full-width timeline: fits (ICP job: paste, pick, download). Left=input, right=output is a clear map.
- Panel system like Premiere (tab groups, drag between groups, resize, add/remove, Save layout, Reset): conflicts. ICP: not technical, solo; 0045/0385. No ICP point needs custom layouts. Fix: fixed two-column layout, panels open/close from one menu, keep Reset only.
- Top bar A (dots, title, Panels, Help, gear; no toggles, no Details, no presets): fits (0045). Presets dropped is right. But "Save layout" survives in the Panels menu: remove with the panel system.
- Top-right buttons icon-only until clicked, then label appears: questionable. Non-technical user cannot tell Panels from Layout; label appears only after the click (0381). Fix: tooltips on hover and keyboard focus at minimum; Help "?" is fine as is.
- Campaign chip + "2 of 3 today" in top bar: fits (ICP: several campaigns, quota per campaign, "every quota done sooner"). Conflicts with flow-first-run (campaigns introduced later) and cross-audit 9 (picker hidden until a campaign exists). Fix: chip hidden until a campaign exists.
- Panel groups (left Bank | Transcript | Markers, right Export | History): questionable. Five tabs plus a transcript lane is a lot for "under 15 clips a day"; see section 4.
- Tab strip overflow scrolls sideways with fades, no bar, selecting scrolls into view: fits CLAUDE.md. Check keyboard route (arrow keys between tabs) is specified; it is not. Gap for build.
- Export panel rename (Clips to Export): questionable. ICP says made clips are the product; "Export" is a Premiere word for a user who does not edit in Clipr and the lane on the timeline is still "Clips". Reason given is output settings, which have since moved to the footer, so the reason has lapsed. Fix: revert to Clips, or confirm.
- History tab (A, grouped by day, search): questionable. Bank already holds one record and marks moments made (cross-audit 11), and Export shows today's clips. ICP reason (repost on every platform) is real but "Posted" marker was dropped, so History cannot say what is left to post. Fix: fold into Export as "Earlier" or drop for v1.
- Search pill component shared by Bank and History: fits (consistency, TG-0060). Filter pills with combine rules are more than a clipper at under 15 clips a day needs; plain text filter would do (0367).

Timeline
- Filmstrip kept (Liam overrode flow): questionable. ICP says scrubbing was NOT confirmed as a pain; costs Engine thumbnails. Defensible for vlogs and action with no speech. Fix: ship plain track first, add filmstrip lazily.
- Timeline body C (dim unused, bright made, names row): fits. Clear state of what is done.
- Joined clip bar (one connected bar, solid sections, dashed "skipped Ns"): fits. Joined sections are the ICP differentiator.
- Building a joined clip from scratch (4 steps, no transcript needed): fits strongly (ICP edge, 0385: reveal in order).
- Clip tool (scissors) "marks, never cuts": questionable. A scissors that does not cut, next to a button called Clip, in a product whose ICP is "just a downloader". Fix: rename to range tool or drop; I/O keys and drag already set a range.
- Tool rail to bottom bar: five tools (pointer, clip, flag, hand, zoom): questionable. Hand and pointer duplicate wheel scroll and click. Two ways to set a range plus M plus flag tool = three ways to mark (0367). Fix: pointer, range, zoom; M key for flags.
- Transcript lane above Source (A, eye toggle) and lane label with no hide icon: questionable. Second entry says the label has no icon and is shown via Layout/top bar, but the Layout menu no longer exists (top bar A). Source note says "read from a garbled voice note; confirm". Treat as unconfirmed.
- Zoom slider with Fit: fits.
- Full bleed timeline, tools in one lifted bar: fits (layout only).
- Clip name label on timeline (click to rename, ellipsis, tooltip): fits (0397 name auto-filled).
- Header IN / OUT / LENGTH, 22 px length: fits. I, O, M keys only, never buttons: fits (0385).
- Header bullet saying "no IN/OUT labels" vs earlier "labelled IN/OUT/LENGTH": minor stale, see section 2.

Preview and transport
- One preview, selection drives playback (no tab): fits (0397, removes a decision). Supersedes the earlier Clip|Video tab wording at lines 'Preview header' and 'Clip tab and Video tab'.
- Transport (loop, 1x cycle, step 5, play, volume cycle, full screen): fits. Click-to-cycle speed and volume hide state (0381); fix: tooltip shows current value.
- Full-screen with slim bar: questionable. Cheap but no ICP point; "no skip buttons" wins. Low priority; defer.
- Preview scrubber C (one 5 px track brighter inside zoomed part): questionable. Subtle encoding a non-technical user will not read; harmless. Fix: plain track.
- Preview header (time left, total right): fits.

Clip action
- Split Clip button (B), label always "Clip", chevron opens where-clips-go: fits ICP naming (cross-audit 5). Sticky destination menu with five items questionable, see section 2(a).
- Clip when it cannot run: dimmed, reason on hover only: questionable. 0381/0380: a greyed button with a reason hidden behind hover fails on trackpad-less and keyboard use, and Help already has "Why is Clip greyed out?" which shows the cue is not working. The timeline hint "Drag on the timeline..." already exists. Fix: reason also as the button's accessible label and as the timeline hint.
- Clip menu editors (Premiere, Final Cut, Resolve, CapCut) with tick: fits ICP (editors equal, none default) but see handoff.
- New clip row with focused name, Enter keeps, refresh gives next: fits (0397). Refresh adds one control; harmless.
- Clip row progress on the edge plus Preparing state: fits (0381).
- Done = saved name, Undo 8 s with draining ring: fits (0392). Icon-only row buttons (folder, In editor) labelled on hover: questionable; two of three icons are not self-evident to a non-technical user (0381). Fix: keep Show in Finder as text on the most recent row.
- Undo 8 s everywhere: fits (supersedes 6 s).
- Free offline auto-name (RAKE/TF-IDF, fallback title plus number): fits (0397, 0319). Best-fitting decision in the set.

Markers and transcript
- Markers panel A review list (time, words, status; flags are rough): fits the "watch and mark" decision. Trim next flag, 30 s range: fits (0397).
- Join tag in a bordered group "Both have a range": questionable. Cue is visual (TG-0302 preference), but a Join tag on a list row is hard to find, and flow-joined already offers + section. Third route to join (+ section, Shift-drag, markers). Fix: keep + section and drag; drop Join from markers unless tested.
- No batch Clip from raw flags: fits (flags are rough). Conflicts in the log with flow-core-loop's "Cut all markers", see 2(a).
- Transcript tab A (timestamped lines, drag to set range, snap to word): questionable. Duplicates the lane. ICP: transcript is a helper, not main (flow-core-loop); drag-select-text is the one transcript behaviour a podcast clipper will want. Fix: keep the tab, drop the lane.
- Flag tool via click or M: fits.

Dismissing and support
- Campaign day end cards (Next video, Done for today, Nothing waiting): fit ICP quota loop (0296 one clear action); no popup, no sound is right. Shift N fits.
- Clip name for dubs "Honest Version ES": conflicts with the two-word name rule (flow-core-loop). Fix: language as a tag in the row, or relax the rule explicitly.
- Audio languages in the footer: questionable on ICP, fine on form. The ICP never mentions foreign-language pages; the card answer is Liam's, shown only when dubs exist (0385). Fix: keep hidden-unless-dubs, but remove the always-present MP4 and 1080p buttons (finding 1).
- Footer sentence "Makes 2 clips [MP4][1080p][Original + ES] to [folder]": fits as one calm status line (0381); conflicts on the format buttons. Folder button duplicates Settings.
- Help sidebar C (search plus five common questions, Replay tips, Keyboard, Report, About): fits (0381). Search field over five questions is surplus; drop until there are 15 answers.
- Settings drawer C (Campaigns, Editor, Clips folder; three toggles): fits (0385, 0367, 0045 explicitly). "Send a report if Clipr crashes" toggle conflicts with flow-breaks, see 2(a).
- Settings second views (campaign: quota stepper, extra seconds 0/1/2, languages, folder, delete link): fits quota ICP. Extra seconds: fits (handles). Tier, topic and schedule have no Settings view, see 4(c).
- Next video / Done for today A: fits.
- Nothing waiting for a campaign A: fits (steers to one action, 0296).
- Logo lockup with wordmark: conflicts with CLAUDE.md "stands alone, no wordmark". Already flagged by Liam's thread; action-plan says the CLAUDE.md line changes in the same build. Needs the rule update, not silence.
- Process notes, board rebuild notes, canvas version notes: not decisions; no verdict.

