import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { stamp, timedTranscriptText, wordsInRanges } from "../../../shared/utils/transcriptWords";

const L = (start: number, end: number, text: string) => ({ start, end, text });

test("Copy transcript carries YouTube's time on every line", () => {
  const lines = [L(0, 4, "welcome back"), L(4324, 4330, "  the honest version "), L(4331, 4335, "")];
  assert.equal(stamp(4324), "[1:12:04]");
  assert.equal(timedTranscriptText(lines), "[0:00:00] welcome back\n[1:12:04] the honest version");
  assert.equal(wordsInRanges(lines, [{ start: 4324, end: 4340 }], { timestamps: true }), "[1:12:04] the honest version");
  assert.equal(wordsInRanges(lines, [{ start: 4324, end: 4340 }]), "the honest version", "untimed stays as before for other callers");
});

test("the transcript's copy menu has no source link and no Symbols and phrases; the video's own ⋯ has Copy source link", () => {
  const menu = readFileSync("src/renderer/src/features/transcript/components/TranscriptCopyMenu.tsx", "utf8");
  assert.doesNotMatch(menu, /Source link|Symbols and phrases ›|openSymbols/);
  assert.match(menu, /timedTranscriptText\(lines\)/);
  const panel = readFileSync("src/renderer/src/features/workspace/components/VideosPanel.tsx", "utf8");
  assert.match(panel, /label: "Copy source link"/);
  const ctl = readFileSync("src/renderer/src/features/workspace/hooks/useVideosController.ts", "utf8");
  assert.match(ctl, /writeText\(sourceLinkFor\(row\.videoId\)\)/);
});
