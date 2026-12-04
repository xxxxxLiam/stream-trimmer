import assert from "node:assert/strict";
import test from "node:test";
import { PURPLE_CAPTION_STYLE } from "../../../../common/utils/burnCaptionStyle";
import { buildAutoEditPayload, toJoinedTimeline } from "./autoEditPayload";

const w = (text: string, start: number, end: number) => ({ text, start, end });
// "hello there" (0.0-1.0) then a 2s silence, then "general kenobi" (3.0-4.0)
const lines = [{ start: 0, end: 4, text: "hello there general kenobi", words: [w("hello", 0, 0.5), w("there", 0.5, 1), w("general", 3, 3.5), w("kenobi", 3.5, 4)] }];

test("pauses cut: kept ranges come back on the joined clip's own timeline", () => {
  const p = buildAutoEditPayload({ transcript: lines, sections: [{ start: 0, end: 4 }], pauseSetting: "natural", captionsOn: false });
  // pauseSetting and the transcript's own timed words are always carried alongside real work now
  // (word-timing brief step 5): every auto-edited clip with pause cuts on also gets a Whisper
  // re-time engine-side, aligned against these words, so repeat-cuts can run even on a clip this
  // function already cut perfectly well itself.
  assert.deepEqual(p, {
    keptRanges: [{ start: 0, end: 1.1 }, { start: 2.9, end: 4 }],
    pauseSetting: "natural",
    transcriptWords: [w("hello", 0, 0.5), w("there", 0.5, 1), w("general", 3, 3.5), w("kenobi", 3.5, 4)],
  });
});

test("two sections: the second section's ranges sit after the first's length", () => {
  const out = toJoinedTimeline([{ start: 10, end: 14 }, { start: 100, end: 104 }], [{ start: 11, end: 12 }, { start: 101, end: 103 }]);
  assert.deepEqual(out, [{ start: 1, end: 2 }, { start: 5, end: 7 }]);
});

test("captions are re-timed through the cuts: nothing is said in the removed pause", () => {
  const p = buildAutoEditPayload({ transcript: lines, sections: [{ start: 0, end: 4 }], pauseSetting: "natural", captionsOn: true })!;
  assert.match(p.captionsAss!, /Dialogue:/);
  assert.match(p.captionsAss!, /hello there/);
  const cut = p.captionsAss!.split("\n").filter((l) => l.startsWith("Dialogue:") && l.includes("general"));
  assert.ok(cut.length > 0 && cut.every((l) => !l.includes("0:00:03")), "general starts at 1.1s of the cut clip, not 3s");
});

test("vertical needs no word timing: it carries on its own, even with no transcript at all", () => {
  const p = buildAutoEditPayload({ transcript: undefined, sections: [{ start: 0, end: 4 }], pauseSetting: "off", captionsOn: false, verticalOn: true });
  assert.deepEqual(p, { vertical: true });
});

test("vertical sits alongside pause cuts and captions when all three are on", () => {
  const p = buildAutoEditPayload({ transcript: lines, sections: [{ start: 0, end: 4 }], pauseSetting: "natural", captionsOn: true, verticalOn: true })!;
  assert.equal(p.vertical, true);
  assert.deepEqual(p.keptRanges, [{ start: 0, end: 1.1 }, { start: 2.9, end: 4 }]);
  assert.match(p.captionsAss!, /Dialogue:/);
});

test("vertical captions are built against the 1080x1920 canvas the crop leaves, not the original 16:9 — a caption built for the wrong canvas is exactly what could land outside the cropped frame", () => {
  const horizontal = buildAutoEditPayload({ transcript: lines, sections: [{ start: 0, end: 4 }], pauseSetting: "off", captionsOn: true, verticalOn: false })!;
  const vertical = buildAutoEditPayload({ transcript: lines, sections: [{ start: 0, end: 4 }], pauseSetting: "off", captionsOn: true, verticalOn: true })!;
  assert.match(horizontal.captionsAss!, /PlayResX: 1920/);
  assert.match(horizontal.captionsAss!, /PlayResY: 1080/);
  assert.match(vertical.captionsAss!, /PlayResX: 1080/);
  assert.match(vertical.captionsAss!, /PlayResY: 1920/);
});

test("a chosen style that isn't Glow Caption actually changes what's burned in", () => {
  const p = buildAutoEditPayload({ transcript: lines, sections: [{ start: 0, end: 4 }], pauseSetting: "off", captionsOn: true, burnStyle: PURPLE_CAPTION_STYLE })!;
  assert.match(p.captionsAss!, /HELLO THERE/, "Purple Caption's allCaps must actually run, not just sit unused on the style object");
});

test("nothing to bake AND nothing asked for is no payload at all", () => {
  assert.equal(buildAutoEditPayload({ transcript: lines, sections: [{ start: 0, end: 4 }], pauseSetting: "off", captionsOn: false }), undefined);
});

test("nothing to bake here (no reliable word timing) still sends the settings, so the engine can time the clip's own audio itself (word-timing brief step 5 — this is the fix for the gap PR #365 only warned about)", () => {
  assert.deepEqual(
    buildAutoEditPayload({ transcript: [{ start: 0, end: 4, text: "x" }], sections: [{ start: 0, end: 4 }], pauseSetting: "natural", captionsOn: true }),
    { pauseSetting: "natural", captionsOn: true, captionChars: undefined, captionWords: undefined },
  );
  assert.deepEqual(
    buildAutoEditPayload({ transcript: undefined, sections: [{ start: 0, end: 4 }], pauseSetting: "natural", captionsOn: true }),
    { pauseSetting: "natural", captionsOn: true, captionChars: undefined, captionWords: undefined },
  );
});

test("the chosen style is sent alongside the raw settings too, so the engine's own audio-timing fallback (step 5) burns the right look instead of silently defaulting to Glow Caption", () => {
  const p = buildAutoEditPayload({ transcript: undefined, sections: [{ start: 0, end: 4 }], pauseSetting: "off", captionsOn: true, burnStyle: PURPLE_CAPTION_STYLE });
  assert.equal(p?.burnCaptionStyle?.id, "purple-caption");
});

test("Glow Caption is left out of the fallback payload — it's the engine's own default, so there's nothing new to send", () => {
  const p = buildAutoEditPayload({ transcript: undefined, sections: [{ start: 0, end: 4 }], pauseSetting: "off", captionsOn: true });
  assert.equal(p?.burnCaptionStyle, undefined);
});

test("App sends the payload only for the original track of a non-location campaign with Finished video ticked, and the download request carries it", async () => {
  const { readFileSync } = await import("node:fs");
  const app = readFileSync("src/renderer/src/routes/App.tsx", "utf8");
  assert.match(app, /if \(language \|\| !campaign \|\| campaign\.kind === "location"\) return undefined;/);
  assert.match(app, /effectiveDestination\(getClipDestination\(\), autoEditSummary\(campaign\) !== "Off"\) !== "video"\) return undefined/);
  assert.match(app, /const autoEdit = autoEditFor\(toCut, plan\.language, freshTranscript\)/);
  assert.match(app, /const autoEdit = autoEditFor\(clip\.segments, plan\.language, freshTranscript\)/);
  const dl = readFileSync("src/renderer/src/modules/clipper/hooks/useClipDownloadMutations.ts", "utf8");
  assert.match(dl, /opts\?\.autoEdit \? \{ autoEdit: opts\.autoEdit \} : \{\}/);
});
