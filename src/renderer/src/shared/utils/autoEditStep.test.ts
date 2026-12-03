import assert from "node:assert/strict";
import test from "node:test";
import { readStep, stepText } from "./autoEditStep";

test("a step from the engine reads as '<name> · <n> of <total> steps'; one step is just the name", () => {
  assert.equal(stepText(readStep({ name: "Cutting pauses", index: 2, total: 4 })!), "Cutting pauses · 2 of 4 steps");
  assert.equal(stepText(readStep({ name: "Making the video", index: 1, total: 1 })!), "Making the video");
});

test("anything that is not a whole step is no step, so nothing is invented", () => {
  for (const bad of [undefined, null, "x", {}, { name: "", index: 1, total: 2 }, { name: "A", index: 3, total: 2 }, { name: "A", index: 0, total: 2 }, { name: "A", index: "1", total: 2 }]) {
    assert.equal(readStep(bad), undefined);
  }
});
