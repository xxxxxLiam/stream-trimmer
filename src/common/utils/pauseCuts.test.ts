
import { mergeShortPieces, MIN_PIECE_SECONDS, pauseCutRanges } from "./pauseCuts";
import { test as minTest } from "node:test";
import assert from "node:assert/strict";

minTest("no kept piece is shorter than the minimum, and the longest pauses stay cut", () => {
  // words every 0.3 s with a 0.2 s gap (cut) between each pair of 0.1 s words, plus one real 1 s pause at 3.0 s
  const words: { start: number; end: number }[] = [];
  let t = 0;
  for (let i = 0; i < 10; i++) { words.push({ start: t, end: t + 0.1 }); t += 0.3; }
  t += 1; // real pause
  for (let i = 0; i < 10; i++) { words.push({ start: t, end: t + 0.1 }); t += 0.3; }
  const kept = pauseCutRanges(words, "tight", { start: 0, end: t }, MIN_PIECE_SECONDS);
  for (const k of kept) assert.ok(k.end - k.start >= MIN_PIECE_SECONDS - 1e-9, `piece ${k.start}-${k.end}`);
  assert.ok(kept.some((k, i) => i > 0 && k.start - kept[i - 1].end > 0.8), "the real 1 s pause is still cut");
  assert.ok(kept.length <= 4, `${kept.length} pieces`);
});

minTest("mergeShortPieces joins across the smaller pause and leaves a lone piece alone", () => {
  const r = mergeShortPieces([{ start: 0, end: 0.5 }, { start: 0.6, end: 1.0 }, { start: 3, end: 6 }], 1);
  assert.deepEqual(r, [{ start: 0, end: 1.0 }, { start: 3, end: 6 }]);
  assert.deepEqual(mergeShortPieces([{ start: 0, end: 0.2 }], 1), [{ start: 0, end: 0.2 }]);
});
