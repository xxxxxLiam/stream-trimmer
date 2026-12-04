import assert from "node:assert/strict";
import test from "node:test";
import { buildSrt, srtTime } from "./captionSrt";

test("srtTime formats HH:MM:SS,mmm, zero-padded", () => {
  assert.equal(srtTime(0), "00:00:00,000");
  assert.equal(srtTime(1.5), "00:00:01,500");
  assert.equal(srtTime(61.234), "00:01:01,234");
  assert.equal(srtTime(3661.001), "01:01:01,001");
});

test("negative control: without zero-padding the hour/minute/second fields, '00:00:1,500' would be invalid SRT", () => {
  const naive = (s: number) => `${Math.floor(s / 3600)}:${Math.floor((s % 3600) / 60)}:${Math.floor(s % 60)}`;
  assert.notEqual(naive(1.5), "00:00:01");
  assert.equal(srtTime(1.5).split(",")[0], "00:00:01");
});

test("buildSrt numbers cues from 1 and lays out the standard block shape", () => {
  const out = buildSrt([
    { start: 0, end: 1.2, text: "hello world" },
    { start: 1.2, end: 2.5, text: "second line" },
  ]);
  assert.equal(
    out,
    "1\n00:00:00,000 --> 00:00:01,200\nhello world\n\n2\n00:00:01,200 --> 00:00:02,500\nsecond line\n",
  );
});

test("buildSrt on no captions gives an empty document", () => {
  assert.equal(buildSrt([]), "");
});
