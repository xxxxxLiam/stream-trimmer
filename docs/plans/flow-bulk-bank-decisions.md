# Flow 4, bulk import to bank to download all: Liam's decisions (Design thread)

## Step 1: what can be brought in (decided, card)
Paste a list of timestamps, drop a .txt or .csv on the window, and paste rows straight from a spreadsheet (video, campaign and times in columns).

## Step 2: the import preview (decided, card)
A checked list of rows with video, times and length, problems marked in place with the reason, edit a row in place, and a button to bank only the good rows and keep the problem ones to fix later. Nothing is lost.

## Step 3: the bank (decided, card)
One list grouped by campaign, each row showing done or waiting; filter by video or status and search by name; a quiet done-of-total count per campaign (for example 2 of 2 today).

## Liam, in words: what the bank is for (reframes this flow)
The bank is a record of potential clips to come back to, not a bulk downloader. Typical case: a new video drops from a creator and Liam works on it, while an older video already has banked clips. When there is no new content he wants to open the bank, see the videos he has not finished, and download banked clips one by one, without re-analysing or re-watching the originals. He would never really download in bulk. "Download all" can exist as an option but is not a main thing and is lowest priority.
Draw implication: flow 4 is "bank to come back to later" (save, find what is left, pick one, clip it), with Download all in Later.

## Step 4: picking a banked moment (decided, card)
Open the bank, pick a moment and press Clip, with a quick look at the banked range without reopening the whole video, and a suggested next one: the oldest unfinished moment per campaign highlighted, one tap to start.

## Liam, in words: the schedule behind "suggested next" (new area, for Planning first)
Liam keeps a tracker with a schedule: two videos a day, sometimes a third, each slot with a best posting time, a topic and a tier. The bank's suggested next moment could be based on it (match the day's topic and tier). Users would add or import their own schedule. Not a main feature in people's faces and may not be used by everyone, but not hidden either. Useful for Liam himself. Liam will send an example of the tracker; not received yet. Until then the suggested next stays "oldest unfinished per campaign".

## What Liam's tracker shows (Tyler Oliveira Command Tracker, uploaded 2026-11-24; a campaign tracker for one creator)
- Weekly schedule: one row per day with slot time (18:30 SAST), a lane (topic) and a tier (1 to 3). Lanes rotate so no topic runs two days in a row. Liam's own campaign has 1 a day in that file; he says his real cadence is 2 a day, sometimes 3.
- Clip bank cards: id, lane, tier, 2-word title, length, download ranges (several ranges per card, each with the source link, start and end, with about 10 seconds padding), banner text, a "Made" line, and notes.
- So a banked moment in Clipr needs: source video, one or more ranges (joined sections), a 2-word name, optional topic (lane) and tier, status (waiting, made). The schedule is day + time + topic + tier; "suggested next" picks the oldest waiting moment whose topic and tier match today's slot.
- The tracker is an AI-assisted clip desk with creator-specific rules (watermark, hashtags, caption styles). Those are out of scope for Clipr (Clipr is a downloader).

## Step 5: topic, tier and schedule (decided, card)
Optional topic and tier labels on each moment, a quiet weekly schedule (day, time, topic, tier) tucked away rather than in the user's face, suggested next follows today's slot, and importing a schedule from a pasted sheet. Planning owns this new area first.
Still open: how a moment gets into the bank while working (Save for later, markers bank themselves, mark a video finished).

## Step 6: getting a moment into the bank (assumed, Liam said "next")
Liam said "next" instead of answering this card, so the card was closed with the recommended option, to be confirmed when the board is reviewed: a Save for later button next to Clip, markers (M) bank themselves, and a way to mark a video finished so it leaves the to-do list.

## Correction (Liam, in words, 2026-11-24): each campaign has its own schedule
The schedule is per campaign, not one global schedule. Each campaign has its own slots (day, time, topic, tier) and its own quota. "Suggested next" and "today" work per campaign. Importing a schedule imports into one campaign. Flow 4 board wording ("Quiet weekly schedule") and flow 5 must say per campaign.

## Liam, in words (2026-11-24): a rating on every banked moment
Every moment in the bank can carry a rating, by tier, by topic, or an actual rating he sets. The rating matters most for Liam: it is his estimate of potential reach, virality, engagement and potential, based on each campaign's data (his tracker lists what performs, and a bank of videos that did well and can be remade). Suggested next picks the highest-rated moment that matches the slot's topic. If nothing fits the slot, the answer is that a new long-form video must be banked from. Most users will have this feature but not use it; Liam uses it a lot. Quiet, never forced.

## Liam, in words (2026-11-24): ratings come in with the import (replaces the rating card)
The rating, category, tier, topic and name for each banked moment come from the import: an external AI Liam uses judges the videos and produces timestamps with the video name, rating, category, tier and topic, and he imports that. Manual rating is rare and basic: just the user's own score. So the import format must carry these columns, and the bank must show and use them (suggested next = highest rating matching the slot's topic). The rating scale is whatever the import supplies; Clipr does not judge.

## Import format (decided, card)
A pasted table with named columns (video link, start, end, name, rating, topic, tier; missing columns are fine), plus a "Copy format" button that gives the user's AI the exact column layout to reply in. JSON or CSV files were not chosen beyond the .txt/.csv drop already decided.
