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

test("both cut paths mark the range used when they start, and take it back if nothing was made", () => {
  const app = readFileSync(new URL("../../../routes/App.tsx", import.meta.url), "utf8");
  const hand = app.slice(app.indexOf("const cutClip = useCallback"), app.indexOf("const cutQueue"));
  const bank = app.slice(app.indexOf("const cutBankedNow = useCallback"), app.indexOf("const cutBanked = "));
  for (const [name, body] of [["hand", hand], ["bank", bank]] as const) {
    const use = body.search(/recordUse\(videoId, /);
    const dl = body.indexOf("await download(");
    assert.ok(use > 0 && dl > use, `${name}: used before the download starts`);
    assert.match(body, /if \(!madeAny[^)]*\) forgetUse\(videoId,/, `${name}: forgotten when nothing was made`);
  }
});
