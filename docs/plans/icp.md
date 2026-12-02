# Clipr ideal customer profile (ICP)

Confirmed by Liam, attribute by attribute, on 2026-11-23 (Planning: Define Clipr ICP). Answers and their wording are logged in [icp-cards.md](icp-cards.md). Liam clips for an agency himself, so answers marked "in words" come from first-hand practice at one agency, not a survey.

## In one paragraph

A solo freelance video editor who clips for an agency or clients, across several campaigns a day. Each campaign wants a small daily quota of clips (for example 2 a day), so the user cuts fewer than 15 clips a day in total but has to deliver every campaign's quota on time, with clips good enough to win views. They paste a YouTube link, find the moments, and download only those sections, sometimes joined into one file. Then they finish the clip in CapCut, Final Cut or Premiere and post it everywhere. They are a video editor, not a technical user, and they come to Clipr expecting "just another YouTube downloader".

## Attributes

| Attribute | Confirmed answer |
|---|---|
| Who | Freelance clipping video editor, cutting clips from other people's long videos |
| Team | Solo: one person, one machine; no accounts, sharing or roles |
| Volume | Under 15 clips a day, spread across campaigns (a quota per campaign, not raw volume) |
| Campaigns | Several campaigns a day, for different creators or clients; clips must stay separate per campaign |
| Pay | A mix (one agency's model): a retainer per campaign (e.g. 2 videos a day); follower milestones at 1k, 5k, 10k, 15k, 25k and 50k paying a bonus or a raise, or an early retainer for strong work; view-based contests (e.g. 500k views in a week or on one video, sometimes best-of-3, sometimes one winner) |
| Source content | Varies by campaign: podcasts of an hour or more, and lifestyle creators' 10 to 20 minute videos. Build for both, not one length |
| Source platform | YouTube links now. Kick (and maybe Rumble) later, because some creators post only there. Twitch unknown |
| Editor | A mix across users: Premiere Pro, Final Cut Pro, DaVinci Resolve and CapCut count equally, with no single default (Resolve added by Liam, 2026-11-24). The user picks theirs in Settings |
| Computer | Mac and Windows about equally; both builds are first-class |
| Posting | Every clip goes to YouTube Shorts, TikTok, Instagram and Facebook; X is optional |
| Technical level | Video editor, not technical: no jargon, no command line, no codec choices up front |
| Out of scope | Editing and reframing to vertical. Clipr is a downloader. Captions only as timed words handed to Final Cut in the user's own caption template (Liam, 29 Nov); never a caption editor. Back burner, not now: a built-in editor (see below) |

## Core job (Liam's confirmed wording)

Clipr's base is the familiar YouTube downloader flow: paste a link, pick the moments, download them. Everything must be doable that way, and first-timers should feel at home. The power features (bulk transcript import, a saved bank of moments, joined clips) are always there and on by default, not hidden. They improve that same flow rather than replacing it, so users find them and grow into them.

## Pains, and what sets Clipr apart

1. **Downloading hours of video to use seconds.** This is the main pain.
2. **Ads** on online YouTube downloaders. Clipr has none.

Liam's view is that existing downloaders often have good features, but many can't download only part of a video. None he has seen can join several sections (say 0:00 to 0:05 plus 1:00 to 2:00) into one download. That joined section download is Clipr's clearest edge.

Not named as a main pain: scrubbing through the video to find moments (this was Planning's guess, and Liam did not confirm it).

## What this changes for planning

- The "more clips per hour" test still holds, but read it as "every campaign's quota done sooner, and done well". The user is not chasing clip count for its own sake.
- First impression matters: the app must read as a normal downloader on first open, with the extras visible but never in the way.
- Source length varies, so transcript and section tools must work on a 15 minute video as well as a 2 hour one.
- **Brief for a build thread (Planning does not edit repos):** CLAUDE.md's "Who this is for" says "many short vertical clips… across several client campaigns a day". Bring it in line with this ICP: a daily quota per campaign, under 15 clips a day in total, and sources from 10 minutes to multi-hour.

## Back burner: a built-in editor

Liam (2026-11-23): turning Clipr into real editing software, so clips stay in Clipr instead of going to Final Cut or Premiere, is an idea for later, not now. A possible starting point is an open-source Rust editor Liam named as "Filmcraft" from ArtCraft. Before any reuse, Planning should confirm the project, its licence and whether its stack fits an Electron app. Downloading stays the main thing until Liam says otherwise.

## Evidence limits

- The mentor vault describes the content being clipped, not the clippers. Its long-form videos average 11 to 14 minutes, and only 58 of 1,631 run past an hour.
- The pay model and campaign structure come from one agency (Liam's). Other agencies and per-view platforms may differ.
- None of this has been checked against other clippers. A customer-research pass (interviews, clipper communities) would test it.
