# Plan: suggested clip names (offline)

Owner to build: Engine (naming service), Renderer (clip row). Waits until the restructure lands. Source: Liam on the workspace cards, 2026-11-24 ([workspace-decisions.md](workspace-decisions.md)), plus the naming rule in [flow-core-loop-decisions.md](flow-core-loop-decisions.md).

## What Liam decided
- When a clip is made, its name fills in automatically from what is said inside its In–Out range. The name is selected, so Enter keeps it, typing replaces it, and a refresh button gives the next suggestion. Renaming stays free.
- Free and offline: no account, no online AI, no model download. Keep it cheap.
- Two words at most. One name = file name = video title = editor project title. Repeats get a quiet number ("Honest Version 2").
- No transcript (vlog, action footage): the video title plus a number.

## How it works (no new decisions needed)
1. Take the transcript lines inside the range, after the rolling-caption duplicates are merged (same Engine brief as word snapping). For joined sections, use every range.
2. Split into words and drop filler and stopwords (a, the, like, um, gonna, I'm, ma'am...). Drop pairs of the same word ("doing doing").
3. Score each two-word phrase by how often it is said in the range, weighted by how rare it is in the rest of this video's transcript (TF-IDF over 30-second windows). A phrase that runs through the whole video, like the guest's name, scores lower than one special to this moment.
4. The top phrase is the suggestion, in Title Case and made safe for Mac and Windows file names. Refresh walks down the list. If nothing scores, use one distinctive word, then the title-plus-number fallback.
5. The phrase table for a video is built once, when its transcript loads, and reused for every clip.

## Evidence (prototype, 2026-11-24, on mentor-vault transcripts)
- Speed: 0.3 to 0.6 ms per name in plain Python after the table is built, so it costs nothing next to a download.
- Sample suggestions from random 40-second ranges: "Tony Robbins", "Catholic Church", "Playing Field", "Peace Mind", "Red Shirt". Some misses ("I'm I've", "Ma'am Question", "Doing Doing") were caused by contractions and repeated words, which steps 2's filters now remove.
- It's a heuristic, so some names will be plain. That's acceptable because the name is a pre-selected suggestion, not a final title.
- English stopword list only. Other languages fall back to plain frequency until someone asks.
- Not verified against real YouTube captions (cloud sessions can't reach YouTube); vault transcripts stand in.

## Tests the build must ship
- A range with filler and contractions never yields a stopword or contraction in the name.
- A phrase repeated across the whole video loses to one special to the range.
- No transcript gives "<video title> 1", then "2".
- A name is at most two words and is safe on Mac and Windows.
- A regression test with a known range from a fixture transcript, which fails if the scoring is removed.
