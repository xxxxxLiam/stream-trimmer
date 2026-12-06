import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("Clip clears the selection before the cut starts and puts it back on a cancel or failure", () => {
  const src = read("useExportMutations.ts");
  const hold = src.indexOf("holdSelection(seg.store");
  const cut = src.indexOf("await cutBanked(");
  assert.ok(hold > 0 && cut > hold, "selection is held before the cut runs");
  assert.match(src, /if \(!ok\) putBack\(\)/);
  assert.match(src, /catch \{\s*putBack\(\)/);
});

test("the Export panel scrolls to the top when a clip starts making", () => {
  const src = read("../components/ExportPanel.tsx");
  assert.match(src, /scrollRef\.current\.scrollTop = 0/);
  assert.match(src, /\[makingName\]/);
});
