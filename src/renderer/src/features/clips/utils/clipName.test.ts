/**
 * File: clipName.test.ts
 * Path: src/renderer/src/features/clips/utils/clipName.test.ts
 * Description: checkNames' campaign scoping (Liam, 29 Nov): a name clash is only a clash within
 *   the same campaign — the same name in a different campaign is never flagged.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { checkNames } from "./clipName";

test("the same name on two rows in different campaigns is not a clash", () => {
  const problems = checkNames([
    { line: 1, id: null, label: "Alpha Beta", campaign: "Summer" },
    { line: 2, id: null, label: "Alpha Beta", campaign: "Winter" },
  ]);
  assert.deepEqual(problems, []);
});

test("negative control: the same name on two rows in the SAME campaign is still a clash", () => {
  const problems = checkNames([
    { line: 1, id: null, label: "Alpha Beta", campaign: "Summer" },
    { line: 2, id: null, label: "Alpha Beta", campaign: "Summer" },
  ]);
  assert.equal(problems.length, 2);
  assert.match(problems[0].reason, /Every name must be different/);
});

test("a row naming no campaign targets the scope campaign implicitly, so it still clashes with one explicitly naming it", () => {
  const problems = checkNames(
    [
      { line: 1, id: null, label: "Alpha Beta", campaign: "Summer" },
      { line: 2, id: null, label: "Alpha Beta", campaign: null },
    ],
    [],
    "Summer",
  );
  assert.equal(problems.length, 2);
});

test("a name already in the bank for another campaign is not a clash", () => {
  const problems = checkNames(
    [{ line: 1, id: null, label: "Alpha Beta", campaign: "Winter" }],
    [{ id: "b1", name: "Alpha Beta" }],
    "Summer",
  );
  assert.deepEqual(problems, [], "existing belongs to Summer; this row targets Winter");
});

test("negative control: a name already in the bank for the SAME campaign is still a clash", () => {
  const problems = checkNames(
    [{ line: 1, id: null, label: "Alpha Beta", campaign: "Summer" }],
    [{ id: "b1", name: "Alpha Beta" }],
    "Summer",
  );
  assert.equal(problems.length, 1);
  assert.match(problems[0].reason, /already in the bank/);
});

test("a clash on a DIFFERENT video in the same campaign says so, instead of naming a bank id that means nothing off that video (Liam, 29 Nov)", () => {
  const problems = checkNames(
    [{ line: 1, id: null, label: "Alpha Beta", campaign: "Summer", videoId: "vid-2" }],
    [{ id: "B01", name: "Alpha Beta", videoId: "vid-1" }],
    "Summer",
  );
  assert.equal(problems.length, 1);
  assert.match(problems[0].reason, /another video in this campaign/);
  assert.ok(!problems[0].reason.includes("B01"), "a bank id scoped to a different video would mislead, not help");
});

test("negative control: a clash on the SAME video still names the bank id", () => {
  const problems = checkNames(
    [{ line: 1, id: null, label: "Alpha Beta", campaign: "Summer", videoId: "vid-1" }],
    [{ id: "B01", name: "Alpha Beta", videoId: "vid-1" }],
    "Summer",
  );
  assert.equal(problems.length, 1);
  assert.match(problems[0].reason, /already in the bank as B01/);
});
