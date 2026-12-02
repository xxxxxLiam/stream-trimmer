# Clipr bank import format (read from code, rebuild/canvas @ 760a609)

Source of truth: `features/import/utils/momentRows.ts` (table reader), `shared/utils/bankImport.ts` (line reader), `features/clips/utils/clipName.ts` (name rule), `shared/utils/segments.ts` (times). The importer exists: paste into Import, or drop a .csv/.txt on it. Not verified against real YouTube.

## What to produce (give this to the other session)

Reply with ONE table, tab-separated (a comma CSV also works), header row first, one moment per row:

```
video	start	end	name	rating	topic	tier	campaign
```

| column | required | rule |
|---|---|---|
| video | yes (unless pasting into an already-open video) | full YouTube link (watch, youtu.be, shorts, live). Cut-off or non-YouTube link = row flagged "link cut off" |
| start | yes | `H:MM:SS`, `M:SS`, `SS`, decimals ok (`1:12:04`, `38:43`, `72.5`). Minutes/seconds must be under 60 |
| end | yes | same format, must be after start |
| name | no (but strongly wanted) | EXACTLY two words (see name rule). Blank is allowed on the table path and is named from the words later |
| rating | no | any number; clamped to 0-10 (decimals ok, `8.5`). Text like `8/10` or `high` is silently ignored, so write a plain number |
| topic | no | free text (the lane/category). Also accepted as header `category` or `lane`. Kept as written |
| tier | no | free text; `1`, `T1`, `tier 1` all become `1`. Anything else kept as written (`A`). Filters/sorts numerically: 1, 2, 10, then words |
| campaign | no | campaign name. Matching is case-insensitive; a name that does not exist yet is CREATED. Blank = the active campaign (and the import cannot run with no active campaign unless every row names one) |

Header names accepted (case and punctuation ignored, exact words only): video/link/url/source; start/from/in; end/to/out; name/title/label; rating/score; topic/category/lane; tier; campaign/client. Header needs 2+ recognised names including start or video, and must be the first non-blank row. Unknown columns are ignored. No header: tab-separated rows in the order above are read as-is.

## Hard rules (these flag the row, nothing is dropped silently)

- Time not readable -> flagged. End before start -> flagged, one-click Swap. End = start -> flagged.
- Name rule: exactly two words; letters and numbers only (any language); a hyphen or apostrophe may sit between two letters (`Don't-Stop` ok, `Honest Version` ok). Digits, `?!.,:` etc. are not allowed. Every name must be different within the paste AND vs names already in that campaign's bank (case-insensitive), EXCEPT rows on the same video with the same name: those are the sections of one clip (see Several sections in one clip).
- If the video is open and its length is known: start past the end -> flagged "isn't in the video"; end past the end -> moved to the end and marked. Other videos' lengths are not checked.
- Flagged rows stay in the list to fix or skip; "Bank" files only the good rows. Re-importing a range already banked for that video updates nothing new (same ranges = same clip).
- No stated limit on rows, length of a clip, or number of videos in code. Practical advice: keep each clip 15-90 s.

## Several sections in one clip (table format)

Rows with the same video AND the same name (case-insensitive) become the sections of ONE banked clip, in row order; clicking it loads every section on the timeline. Rating, topic, tier and campaign come from the first of those rows. The same name on a different video is still flagged. Copy as text lists each section with its own transcript range.

```
video	start	end	name	rating	topic	tier	campaign
https://www.youtube.com/watch?v=dQw4w9WgXcQ	1:30	2:00	Casino Muslim	9	Story	1	Acme
https://www.youtube.com/watch?v=dQw4w9WgXcQ	8:00	9:00	Casino Muslim
```

## Maximising the banked count from long form

- One row per moment; many moments per video is fine; list several videos in the same table (video column on every row).
- Give each row its own distinct two-word name (name clashes are the most common reason rows are flagged). Names must be exactly two words, so vary the words (`Honest Take`, `Honest Verdict`); digits are allowed inside a word (`Take2 Final`).
- Pad start/end a few seconds (the tracker practice is about 10 s).
- Always fill rating (0-10 plain number), topic, tier (1 to 3), campaign so the bank can sort and "suggested next" (highest rating matching the slot) works.
- Overlaps across rows are not checked; avoid them yourself.

## Full example

```
video	start	end	name	rating	topic	tier	campaign
https://www.youtube.com/watch?v=dQw4w9WgXcQ	12:04	12:52	Honest Version	9	Money	1	Acme
https://www.youtube.com/watch?v=dQw4w9WgXcQ	1:12:04	1:12:46	Hard Truth	8.5	Mindset	T2	Acme
https://youtu.be/9bZkp7q19f0	38:43	39:26	Second Chance	7	Story	3	Nova
https://youtu.be/9bZkp7q19f0	1:05:10	1:06:02	Dont-Look Back	6	Story	3	Nova
```

## Second format (single video, joined moments): plain lines

Only this path supports ONE clip made of several ranges. No video link; it goes to the open video. One clip per line:

```
Money:
T1-01 12:04-12:52 Honest Version
T2-02 1:12:04-1:12:46; 1:30:00-1:30:20 Hard Truth [Mindset] tier:2
```

- Range separators: `-`, `->`, `-->`, `→`, `–`, `—`, `to`. Extra segments after `;` or `+` (joined, in order).
- Optional leading id (`T2-02`); a `T<n>-` prefix sets tier n. Ids must be unique in the paste.
- Heading line ending with `:` sets the category for the lines below it.
- `category:`/`cat:`/`tier:`/`t:` anywhere, or `[Mindset]`, `| Mindset | 2` fields; a field that is only a number or `T2` is the tier, other fields: first is category, rest become a note.
- This line reader has NO rating field: rating is only read from the table format. For rated, multi-video, multi-campaign imports use the table.
- Joined ranges on a line (`a-b; c-d`) now import as one clip with every section.
