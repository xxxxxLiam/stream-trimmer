import { test } from "node:test";
import assert from "node:assert/strict";
import { createSegmentStore } from "../../../shared/hooks/useSegmentsState";
import { holdSelection, restoreSelection } from "./selectionHold";

function setup(bankId: string | undefined = "B1") {
  const store = createSegmentStore();
  store.load([{ start: 10, end: 20 }], bankId);
  const t = { startText: "0:10", endText: "0:20", setStartText(v: string) { this.startText = v; }, setEndText(v: string) { this.endText = v; } };
  return { store, t };
}

test("pressing Clip clears the selection at once", () => {
  const { store, t } = setup();
  const held = holdSelection(store, "B1", t);
  assert.ok(held);
  assert.equal(store.get().segments.length, 0);
  assert.equal(store.get().bankId, null);
  assert.equal(t.startText, "");
  assert.equal(t.endText, "");
});

test("a clip that is not the selection leaves it alone", () => {
  const { store, t } = setup();
  assert.equal(holdSelection(store, "B2", t), null);
  assert.equal(store.get().segments.length, 1);
});

test("cancel brings back the exact selection", () => {
  const { store, t } = setup();
  const held = holdSelection(store, "B1", t)!;
  assert.equal(restoreSelection(store, held, t), true);
  assert.deepEqual(store.get().segments, [{ start: 10, end: 20 }]);
  assert.equal(store.get().bankId, "B1");
  assert.equal(t.startText, "0:10");
  assert.equal(t.endText, "0:20");
});

test("cancel does not overwrite a selection made meanwhile", () => {
  const { store, t } = setup();
  const held = holdSelection(store, "B1", t)!;
  store.load([{ start: 50, end: 60 }]);
  assert.equal(restoreSelection(store, held, t), false);
  assert.deepEqual(store.get().segments, [{ start: 50, end: 60 }]);
});
