/**
 * File: momentRows.test.ts
 * Description: Sheet rows become moments grouped by video; untrustworthy rows are flagged with the
 *   reason and one action (Swap times or Skip), and the person's choices decide what gets banked.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { COPY_FORMAT, checkImportNames, parseMoments, resolveRows } from "./momentRows";

const A = "https://www.youtube.com/watch?v=aaaaaaaaaaa";
const B = "https://youtu.be/bbbbbbbbbbb";
const ctx = { openVideoId: "aaaaaaaaaaa", openDuration: 8073 };
const header = "video\tstart\tend\tname\trating\ttopic\ttier\tcampaign";

test("a sheet with a header: two videos, names, rating, topic, tier and campaign", () => {
  const rows = parseMoments(
    [header, `${A}\t1:31:40\t1:32:18\tHard Truth\t9.1\tMoney\tT1\tOrbit`, `${B}\t0:12:30\t0:13:05\tFirst Hire\t8.8\t\t2\t`].join("\n"),
    ctx,
  );
  assert.equal(rows.length, 2);
  assert.deepEqual([rows[0].videoId, rows[0].start, rows[0].end, rows[0].name], ["aaaaaaaaaaa", 5500, 5538, "Hard Truth"]);
  assert.deepEqual([rows[0].rating, rows[0].category, rows[0].tier, rows[0].campaign], [9.1, "Money", "1", "Orbit"]);
  assert.equal(rows[1].videoId, "bbbbbbbbbbb");
  assert.equal(rows[1].problem, undefined);
});

test("columns in any order, named by their header", () => {
  const rows = parseMoments(["name,end,start,video", `Pay Cut,1:48:46,1:48:02,${A}`].join("\n"), ctx);
  assert.deepEqual([rows[0].name, rows[0].start, rows[0].end], ["Pay Cut", 6482, 6526]);
});

test("end before start is flagged with Swap times; a cut-off link with Skip", () => {
  const rows = parseMoments([header, `${A}\t0:40:00\t0:39:20\tCold Open\t\t\t\t`, "https://www.youtube.com/watch?\t0:01:00\t0:01:30\tLate Night\t\t\t\t"].join("\n"), ctx);
  assert.deepEqual(rows[0].problem, { reason: "end before start", fix: "swap" });
  assert.deepEqual(rows[1].problem, { reason: "link cut off", fix: "skip" });
});

test("a moment that starts past the end of the open video is flagged; one that only ends past it stops at the end", () => {
  const rows = parseMoments([header, `${A}\t2:20:00\t2:21:00\tToo Late\t\t\t\t`, `${A}\t2:14:00\t2:20:00\tRan Over\t\t\t\t`].join("\n"), ctx);
  assert.equal(rows[0].problem?.reason, "This part isn’t in the video");
  assert.equal(rows[1].problem, undefined);
  assert.equal(rows[1].end, 8073);
  assert.equal(rows[1].ranPastEnd, 8073);
});

test("rows with no header still read in the Copy format order", () => {
  const rows = parseMoments(`${A}\t0:08:02\t0:08:35\tHot Take\t7\tMoney\t3\t`, ctx);
  assert.deepEqual([rows[0].name, rows[0].rating, rows[0].tier], ["Hot Take", 7, "3"]);
});

test("plain lines belong to the open video", () => {
  const rows = parseMoments("1:12:04-1:12:46 Honest Version", ctx);
  assert.equal(rows.length, 1);
  assert.deepEqual([rows[0].videoId, rows[0].start, rows[0].end, rows[0].name], ["aaaaaaaaaaa", 4324, 4366, "Honest Version"]);
  assert.equal(parseMoments("1:12:04-1:12:46 Honest Version", { openVideoId: null })[0].problem?.reason, "no video link");
});

test("choices decide what is banked: swap fixes a row, skip removes one, flagged rows stay out", () => {
  const rows = parseMoments([header, `${A}\t0:40:00\t0:39:20\tCold Open\t\t\t\t`, `${A}\t0:10:00\t0:10:30\tGood One\t\t\t\t`, `${B}\t0:01:00\t0:01:40\tOther Video\t\t\t\tOrbit`, "bad link\t0:01:00\t0:01:30\tLate Night\t\t\t\t"].join("\n"), ctx);
  const none = resolveRows(rows, new Set(), new Set());
  assert.equal(none.good.length, 2);
  assert.equal(none.flagged.length, 2);
  assert.deepEqual(none.groups.map((g) => g.videoId), ["aaaaaaaaaaa", "bbbbbbbbbbb"]);
  assert.deepEqual(none.campaigns, ["Orbit"]);
  const swapped = resolveRows(rows, new Set([rows[0].key]), new Set([rows[3].key]));
  assert.equal(swapped.good.length, 3);
  assert.equal(swapped.flagged.length, 0);
  const fixed = swapped.good.find((r) => r.name === "Cold Open")!;
  assert.deepEqual([fixed.start, fixed.end], [2360, 2400]);
});

test("a swap is only honoured on a row whose fix is Swap times", () => {
  const rows = parseMoments([header, "bad\t0:01:00\t0:01:30\tLate Night\t\t\t\t"].join("\n"), ctx);
  assert.equal(resolveRows(rows, new Set([rows[0].key]), new Set()).good.length, 0);
});

test("Copy format names every column", () => {
  for (const c of ["video", "start", "end", "name", "rating", "topic", "tier", "campaign"]) assert.ok(COPY_FORMAT.includes(c));
});

import { planBank } from "./momentRows";
import { importClips } from "../../../shared/utils/bank";
// placeholder from "../../../shared/utils/bank";

test("planBank groups by campaign and video, unnamed rows to the active campaign", () => {
  const rows = parseMoments(
    ["video\tstart\tend\tname\tcampaign",
     "https://youtu.be/AAAAAAAAAAA\t0:10\t0:40\tOne Two\tOrbit",
     "https://youtu.be/AAAAAAAAAAA\t1:10\t1:40\tThree Four\torbit",
     "https://youtu.be/BBBBBBBBBBB\t0:10\t0:40\tFive Six\t"].join("\n"),
    { openVideoId: null },
  );
  const plan = planBank(resolveRows(rows, new Set(), new Set()).good);
  assert.deepEqual(plan.map((b) => [b.campaignName, b.videoId, b.rows.length]), [["Orbit", "AAAAAAAAAAA", 2], [null, "BBBBBBBBBBB", 1]]);
});

test("a rating on a pasted row is kept in the bank", () => {
  const res = importClips({}, "c1", "v1", [{ line: 1, id: null, label: "One Two", segments: [{ start: 1, end: 9 }], rating: 8 }]);
  assert.equal(res.data.c1.v1[0].rating, 8);
});

test("C-13: import flags names the naming rule forbids, repeats, and names already in the bank", async () => {
  const { flagNames } = await import("./momentRows");
  const text = [
    "https://www.youtube.com/watch?v=abcdefghijk\t0:10:00\t0:10:30\tHonest Version",
    "https://www.youtube.com/watch?v=abcdefghijk\t0:11:00\t0:11:30\tToo many words here",
    "https://www.youtube.com/watch?v=abcdefghijk\t0:12:00\t0:12:30\tBig Deal",
    "https://www.youtube.com/watch?v=abcdefghijk\t0:13:00\t0:13:30\tbig deal",
    "https://www.youtube.com/watch?v=abcdefghijk\t0:14:00\t0:14:30\t",
    "https://www.youtube.com/watch?v=abcdefghijk\t0:15:00\t0:15:30\tBad/Name",
  ].join("\n");
  const rows = flagNames(parseMoments(text, { openVideoId: "abcdefghijk" }), [{ id: "b1", name: "Honest Version" }]);
  const by = (k: number) => rows.find((r) => r.key === String(k))!;
  assert.match(by(1).problem?.reason ?? "", /already in the bank/);
  assert.match(by(2).problem?.reason ?? "", /exactly two/);
  assert.match(by(3).problem?.reason ?? "", /Every name must be different/);
  assert.match(by(4).problem?.reason ?? "", /Every name must be different/);
  assert.equal(by(5).problem, undefined, "no name is allowed: it is named when it is made");
  assert.match(by(6).problem?.reason ?? "", /not allowed/);
  assert.ok(rows.every((r) => !r.problem || r.problem.fix === "skip"));
});

test("the same name on two different videos is fine across campaigns (Liam, 29 Nov): only a same-campaign clash is flagged", () => {
  const parsed = parseMoments(
    [header, `${A}\t1:30\t2:00\tHard Truth\t\t\t\tSummer`, `${B}\t8:00\t9:00\tHard Truth\t\t\t\tWinter`].join("\n"),
    { openVideoId: null },
  );
  const rows = checkImportNames(parsed, [], new Set(), new Map());
  assert.ok(rows.every((r) => !r.problem), "different campaigns: the repeated name is not a clash");
});

test("negative control: the same name on two different videos in the SAME campaign is still flagged", () => {
  const parsed = parseMoments(
    [header, `${A}\t1:30\t2:00\tHard Truth\t\t\t\tSummer`, `${B}\t8:00\t9:00\tHard Truth\t\t\t\tSummer`].join("\n"),
    { openVideoId: null },
  );
  const rows = checkImportNames(parsed, [], new Set(), new Map());
  assert.ok(rows.every((r) => r.problem?.name), "same campaign: the repeated name is still a clash");
});

test("a name already in the active campaign's bank doesn't block the same name imported into a different campaign", () => {
  const parsed = parseMoments([header, `${A}\t1:30\t2:00\tHard Truth\t\t\t\tWinter`].join("\n"), { openVideoId: null });
  const rows = checkImportNames(parsed, [{ id: "b1", name: "Hard Truth" }], new Set(), new Map(), [], new Set(), "Summer");
  assert.equal(rows[0].problem, undefined, "the existing bank entry belongs to Summer; this row targets Winter");
});

test("C2-12: skipping one of two rows with the same name frees the other, and a rename clears its flag", () => {
  const parsed = parseMoments(["name\tstart\tend", "Hard Truth\t0:01:00\t0:01:30", "Hard Truth\t0:05:00\t0:05:30"].join("\n"), ctx).map((r, i) => (i ? { ...r, videoId: "bbbbbbbbbbb" } : r));
  const flagged = checkImportNames(parsed, [], new Set(), new Map());
  assert.ok(flagged.every((r) => r.problem?.name), "both are flagged while both count");
  const afterSkip = checkImportNames(parsed, [], new Set([flagged[0].key]), new Map());
  assert.equal(afterSkip[1].problem, undefined, "the twin is no longer flagged against the skipped line");
  assert.equal(resolveRows(afterSkip, new Set(), new Set([flagged[0].key])).good.length, 1);
  const afterRename = checkImportNames(parsed, [], new Set(), new Map([[flagged[1].key, "Second Take"]]));
  assert.deepEqual(afterRename.map((r) => r.problem), [undefined, undefined]);
  assert.equal(afterRename[1].name, "Second Take");
});

test("C4-2: header-less rows in the hint's order (name, start, end) read for the open video, comma or tab", () => {
  const rows = parseMoments(["Honest Version, 1:12:04, 1:12:46", "Big Deal\t0:41:10\t0:41:51\t8.4"].join("\n"), ctx);
  assert.deepEqual(rows.map((r) => [r.name, r.start, r.end, r.problem]), [["Honest Version", 4324, 4366, undefined], ["Big Deal", 2470, 2511, undefined]]);
  assert.equal(rows[1].rating, 8.4);
  // The Copy format (video first) still reads as before.
  const copy = parseMoments(`${A}\t0:08:02\t0:08:35\tHot Take\t7\tMoney\t3\t`, ctx);
  assert.deepEqual([copy[0].name, copy[0].start], ["Hot Take", 482]);
});

test("C4-4: a plain line that runs past the end of the open video says so", () => {
  const rows = parseMoments("2:14:00-2:20:00 Ran Over", ctx);
  assert.equal(rows[0].end, 8073);
  assert.equal(rows[0].ranPastEnd, 8073);
});

test("multi-section: rows with the same video and name are ONE clip, first row speaks for it", () => {
  const parsed = parseMoments(
    [header, `${A}\t1:30\t2:00\tCasino Muslim\t9\tMoney\t1\tOrbit`, `${A}\t8:00\t9:00\tcasino muslim\t3\tOther\t3\tNova`, `${A}\t20:00\t20:30\tSecond Take\t7\t\t2\t`].join("\n"),
    ctx,
  );
  const rows = checkImportNames(parsed, [], new Set(), new Map());
  assert.equal(rows.length, 2);
  assert.ok(rows.every((r) => !r.problem));
  assert.deepEqual(rows[0].more, [{ start: 480, end: 540 }]);
  assert.equal(rows[0].rating, 9);
  assert.equal(rows[0].campaign, "Orbit");
  assert.equal(planBank(resolveRows(rows, new Set(), new Set()).good)[0].rows[0].more?.length, 1);
});

test("multi-section: the same name on a different video is still flagged", () => {
  const parsed = parseMoments([header, `${A}\t1:30\t2:00\tCasino Muslim\t\t\t\t`, `${B}\t8:00\t9:00\tCasino Muslim\t\t\t\t`].join("\n"), ctx);
  const rows = checkImportNames(parsed, [], new Set(), new Map());
  assert.equal(rows.length, 2);
  assert.ok(rows.every((r) => r.problem?.name));
});

test("multi-section: plain lines with a joined range keep every section", () => {
  const rows = parseMoments("T1-01 1:30-2:00; 8:00-9:00 Casino Muslim", ctx);
  assert.deepEqual(rows[0].more, [{ start: 480, end: 540 }]);
});

test("a row matching an EXISTING BANK CARD OF THE SAME NAME within 2s in and out is flagged; Keep marks it instead", () => {
  // Two rows of the same name on the same video merge into one multi-section clip (mergeSections),
  // so a true duplicate can only be a paste row matching something already in the bank.
  const parsed = parseMoments([header, `${A}\t12:00\t12:50\tFirst Take\t\t\t\t`, `${A}\t30:00\t30:40\tThird Take\t\t\t\t`, `${B}\t12:00\t12:50\tFourth Take\t\t\t\t`].join("\n"), ctx);
  const existing = [{ videoId: "aaaaaaaaaaa", start: 12 * 60 + 1, end: 12 * 60 + 51, name: "First Take" }, { videoId: "ccccccccccc", start: 5, end: 50, name: "Nothing Here" }];
  const rows = checkImportNames(parsed, [], new Set(), new Map(), existing);
  assert.equal(rows[0].problem?.duplicate, true);
  assert.match(rows[0].problem?.reason ?? "", /1 s from "First Take"/);
  assert.equal(rows[1].problem, undefined);
  assert.equal(rows[2].problem, undefined, "another video is not a duplicate");
  const kept = checkImportNames(parsed, [], new Set(), new Map(), existing, new Set([rows[0].key]));
  assert.equal(kept[0].problem, undefined);
  assert.equal(kept[0].keptDuplicate, true);
});

test("a same-range row with a DIFFERENT name is not blocked (Liam, 29 Nov): two clips can share a source section", () => {
  const parsed = parseMoments([header, `${A}\t12:00\t12:50\tVillage Chase\t\t\t\t`, `${A}\t12:01\t12:51\tStreet Chase\t\t\t\t`].join("\n"), ctx);
  const rows = checkImportNames(parsed, [], new Set(), new Map());
  assert.equal(rows[1].problem, undefined, "a different name is never blocked, even at the same range");
  assert.equal(rows[1].keptDuplicate, true, "it still imports");
  assert.match(rows[1].overlapNote ?? "", /Overlaps Village Chase/);
  assert.match(rows[1].overlapNote ?? "", /00:12:00-00:12:50/);
});

test("negative control: a same-range row against an existing bank card of a DIFFERENT name is also a warning, not a block", () => {
  const parsed = parseMoments([header, `${A}\t12:00\t12:50\tStreet Chase\t\t\t\t`].join("\n"), ctx);
  const rows = checkImportNames(parsed, [], new Set(), new Map(), [{ videoId: "aaaaaaaaaaa", start: 12 * 60, end: 12 * 60 + 50, name: "Village Chase" }]);
  assert.equal(rows[0].problem, undefined);
  assert.equal(rows[0].keptDuplicate, true);
});

// ---- the script column (plans/script-cut-plan.md step 1) ---------------------------------------

import { mergeSections } from "./momentRows";
import { normalizeBank } from "../../../shared/utils/bank";
import { toParsed } from "../hooks/useImportController";

const V = "https://youtu.be/AAAAAAAAAAA";

test("a script column is read per row, and kept exactly as written", () => {
  const rows = parseMoments(
    ["video\tstart\tend\tname\tscript", `${V}\t0:10\t0:40\tOne Two\tHe waited 10 years, and don't forget it.`].join("\n"),
    { openVideoId: null },
  );
  assert.equal(rows[0].script, "He waited 10 years, and don't forget it.");
});

test("script, words, spoken and text all name the column", () => {
  for (const alias of ["script", "words", "spoken", "text", "Script", "SPOKEN"]) {
    const rows = parseMoments([`video\tstart\tend\tname\t${alias}`, `${V}\t0:10\t0:40\tOne Two\tthe words`].join("\n"), { openVideoId: null });
    assert.equal(rows[0].script, "the words", alias);
  }
});

test("a comma-separated paste can quote a script that has commas", () => {
  const rows = parseMoments(["video,start,end,name,script", `${V},0:10,0:40,One Two,"first, second, third"`].join("\n"), { openVideoId: null });
  assert.equal(rows[0].script, "first, second, third");
});

test("no script column, or an empty cell: no script, the row is exactly as before", () => {
  const plain = parseMoments(["video\tstart\tend\tname", `${V}\t0:10\t0:40\tOne Two`].join("\n"), { openVideoId: null });
  assert.equal("script" in plain[0], false);
  const empty = parseMoments(["video\tstart\tend\tname\tscript", `${V}\t0:10\t0:40\tOne Two\t`].join("\n"), { openVideoId: null });
  assert.equal("script" in empty[0], false);
});

test("a multi-section clip carries one script per section, in row order", () => {
  const rows = parseMoments(
    ["video\tstart\tend\tname\tscript", `${V}\t40:00\t40:20\tOne Two\tthe hook line`, `${V}\t0:10\t0:40\tOne Two\tthe main part`, `${V}\t5:00\t5:10\tOne Two\t`].join("\n"),
    { openVideoId: null },
  );
  const merged = mergeSections(rows);
  assert.equal(merged.length, 1);
  assert.deepEqual(toParsed(merged[0]).segments, [
    { start: 2400, end: 2420, script: "the hook line" },
    { start: 10, end: 40, script: "the main part" },
    { start: 300, end: 310 },
  ]);
});

test("the script is stored on the banked section and survives a reload of the bank", () => {
  const rows = parseMoments(["video\tstart\tend\tname\tscript", `${V}\t0:10\t0:40\tOne Two\tthe words`].join("\n"), { openVideoId: null });
  const res = importClips({}, "c1", "AAAAAAAAAAA", [toParsed(rows[0])]);
  assert.equal(res.data.c1.AAAAAAAAAAA[0].segments[0].script, "the words");
  const reloaded = normalizeBank(JSON.parse(JSON.stringify(res.data)));
  assert.equal(reloaded.c1.AAAAAAAAAAA[0].segments[0].script, "the words");
});

test("Copy format asks the AI for the script column", () => {
  assert.match(COPY_FORMAT, /campaign\tscript/);
  assert.match(COPY_FORMAT, /exact words/);
});

// ---- the hook column (white hook box over the first 5 seconds in Final Cut) -------------------

test("a hook column is read, tidied to one line, and kept", () => {
  const rows = parseMoments(["video\tstart\tend\tname\thook", `${V}\t0:10\t0:40\tOne Two\t"He gave up   everything"`].join("\n"), { openVideoId: null });
  assert.equal(rows[0].hook, "He gave up everything");
});

test("hook and headline name the column; negative control: no column or an empty cell leaves no hook", () => {
  for (const alias of ["hook", "Hook", "headline"]) {
    const rows = parseMoments([`video\tstart\tend\tname\t${alias}`, `${V}\t0:10\t0:40\tOne Two\tthe line`].join("\n"), { openVideoId: null });
    assert.equal(rows[0].hook, "the line", alias);
  }
  const none = parseMoments(["video\tstart\tend\tname\thook", `${V}\t0:10\t0:40\tOne Two\t`].join("\n"), { openVideoId: null });
  assert.equal("hook" in none[0], false);
});

test("a multi-section clip keeps the first hook it finds, wherever in its rows it is", () => {
  const rows = parseMoments(["video\tstart\tend\tname\thook", `${V}\t40:00\t40:20\tOne Two\t`, `${V}\t0:10\t0:40\tOne Two\tthe hook`, `${V}\t5:00\t5:10\tOne Two\tanother`].join("\n"), { openVideoId: null });
  const merged = mergeSections(rows);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].hook, "the hook");
});

test("the hook is banked on the clip, survives a reload, and Copy format asks for it", () => {
  const rows = parseMoments(["video\tstart\tend\tname\thook", `${V}\t0:10\t0:40\tOne Two\tthe hook`].join("\n"), { openVideoId: null });
  const res = importClips({}, "c1", "AAAAAAAAAAA", [toParsed(rows[0])]);
  assert.equal(res.data.c1.AAAAAAAAAAA[0].hook, "the hook");
  assert.equal(normalizeBank(JSON.parse(JSON.stringify(res.data))).c1.AAAAAAAAAAA[0].hook, "the hook");
  const none = importClips({}, "c1", "AAAAAAAAAAA", [toParsed(parseMoments(["video\tstart\tend\tname", `${V}\t0:10\t0:40\tOne Two`].join("\n"), { openVideoId: null })[0])]);
  assert.equal("hook" in none.data.c1.AAAAAAAAAAA[0], false);
  assert.match(COPY_FORMAT, /script\thook/);
  assert.match(COPY_FORMAT, /white box/);
});
