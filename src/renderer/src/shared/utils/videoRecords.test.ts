/**
 * File: videoRecords.test.ts
 * Path: src/renderer/src/shared/utils/videoRecords.test.ts
 * Description: Pins the launch prune of per-video records: what stays, what goes, and that it runs on launch.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { markerMemory } from "../../features/markers/utils/markerMemory";
import { activityStore } from "./videoActivity";
import { pruned, referencedVideos } from "./videoRecords";

test("a video stays while a campaign, the bank, History or an open tab refers to it", () => {
  const keep = referencedVideos({
    campaigns: [{ usedRanges: { inCampaign: [] } }, {}],
    bank: { acme: { inBank: [] } },
    downloads: [{ videoId: "inHistory" }, {}],
    tabs: [{ url: "https://www.youtube.com/watch?v=abcdefghijk" }, { url: "" }, {}],
  });
  assert.deepEqual([...keep].sort(), ["abcdefghijk", "inBank", "inCampaign", "inHistory"]);
});

test("pruned drops the unreferenced and returns the same object when nothing goes", () => {
  const rec = { a: 1, b: 2, c: 3 };
  assert.deepEqual(pruned(rec, new Set(["a", "c"])), { a: 1, c: 3 });
  assert.equal(pruned(rec, new Set(["a", "b", "c", "z"])), rec);
});

test("the Markers memory and the last-clipped record both shrink to what is kept", () => {
  markerMemory.trim("keepMe", 10, { start: 1, end: 2 });
  markerMemory.trim("dropMe", 10, { start: 1, end: 2 });
  activityStore.touch("keepMe", 5);
  activityStore.touch("dropMe", 6);
  const keep = new Set(["keepMe"]);
  markerMemory.prune(keep);
  activityStore.prune(keep);
  assert.deepEqual(Object.keys(markerMemory.get()), ["keepMe"]);
  assert.deepEqual(Object.keys(activityStore.get()), ["keepMe"]);
});

test("the prune runs once on launch from the Shell", () => {
  const app = readFileSync("src/renderer/src/routes/App.tsx", "utf8");
  assert.match(app, /referencedVideos\(\{ campaigns: allCampaigns, bank: bankStore\.get\(\), downloads: getDownloads\(\), tabs \}\)/);
  assert.match(app, /markerMemory\.prune\(keep\);\s*activityStore\.prune\(keep\)/);
});
