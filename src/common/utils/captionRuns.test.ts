/**
 * File: captionRuns.test.ts
 * Path: src/common/utils/captionRuns.test.ts
 * Description: The style extras from Liam's finished Zuhd Ship edit: one bold italic key word, orange
 *   interviewer / white guest, and the roles worked out from face-track speaker segments.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { GUEST_COLOUR, INTERVIEWER_COLOUR, keyWordIndex, speakerAt, speakerRoles, withCaptionRuns } from "./captionRuns";

const TITLE = `                <param name="Position" key="9999/1/100/101" value="0 0"/>
                <text-style-def id="ts9">
                  <text-style font="Avenir Next Condensed" fontSize="64" fontFace="Regular" fontColor="1 1 1 1" alignment="center"/>
                </text-style-def>
`;

test("the key word is the longest word that is not filler, first of equals", () => {
  assert.equal(keyWordIndex("being poor and broke"), 3);
  assert.equal(keyWordIndex("it is a misunderstanding"), 3);
  assert.equal(keyWordIndex("wake somebody up"), 1);
});

test("a caption of only filler words still marks its longest word", () => {
  assert.equal(keyWordIndex("how are you"), 0);
  assert.equal(keyWordIndex("it is not"), 2);
});

test("negative control: a one-word caption, or no words, marks nothing", () => {
  assert.equal(keyWordIndex("misunderstanding"), -1);
  assert.equal(keyWordIndex(""), -1);
  assert.equal(keyWordIndex("... ---"), -1);
});

test("a marked word becomes its own run with a bold italic definition; the rest keep the base one", () => {
  const out = withCaptionRuns(TITLE, "to get there", "cts-1", { emphasis: 1 });
  assert.match(out, /<text-style ref="cts-1">to <\/text-style>/);
  assert.match(out, /<text-style ref="cts-1-e">get<\/text-style>/);
  assert.match(out, /<text-style ref="cts-1"> there<\/text-style>/);
  const strong = /<text-style-def id="cts-1-e">[\s\S]*?<\/text-style-def>/.exec(out)?.[0] ?? "";
  assert.match(strong, /bold="1"/);
  assert.match(strong, /italic="1"/);
  assert.match(strong, /fontFace="Bold Italic"/);
  const base = /<text-style-def id="cts-1">[\s\S]*?<\/text-style-def>/.exec(out)?.[0] ?? "";
  assert.doesNotMatch(base, /bold=|italic=/, "the base run stays as the style has it");
  assert.ok(out.indexOf("<text>") < out.indexOf("<text-style-def"), "text before the definitions");
});

test("negative control: no emphasis gives one run and one definition", () => {
  const out = withCaptionRuns(TITLE, "to get there", "cts-1");
  assert.equal((out.match(/<text-style ref=/g) ?? []).length, 1);
  assert.equal((out.match(/<text-style-def /g) ?? []).length, 1);
});

test("a colour override replaces the style's own fontColor in every run's definition", () => {
  const out = withCaptionRuns(TITLE, "to get there", "cts-1", { emphasis: 1, attrs: { fontColor: INTERVIEWER_COLOUR } });
  assert.equal((out.match(/fontColor="1 0\.55 0 1"/g) ?? []).length, 2);
  assert.doesNotMatch(out, /fontColor="1 1 1 1"/);
});

test("words are escaped", () => {
  assert.match(withCaptionRuns(TITLE, "a & b", "x"), />a &amp; b</);
});

test("speakers: a time inside a span finds its role, outside finds none", () => {
  const spans = [{ start: 0, end: 2, role: "interviewer" as const }, { start: 2, end: 6, role: "guest" as const }];
  assert.equal(speakerAt(spans, 1), "interviewer");
  assert.equal(speakerAt(spans, 2), "guest");
  assert.equal(speakerAt(spans, 9), undefined);
  assert.equal(speakerAt(undefined, 1), undefined);
});

test("roles: whoever talks most is the guest, the other face the interviewer", () => {
  const roles = speakerRoles([
    { start: 0, end: 2, trackId: 7 },
    { start: 2, end: 10, trackId: 3 },
    { start: 10, end: 11, trackId: 7 },
  ]);
  assert.deepEqual(roles.map((r) => r.role), ["interviewer", "guest", "interviewer"]);
  assert.notEqual(INTERVIEWER_COLOUR, GUEST_COLOUR);
});

test("negative control: one face only gives no roles at all", () => {
  assert.deepEqual(speakerRoles([{ start: 0, end: 5, trackId: 1 }, { start: 5, end: 9, trackId: 1 }]), []);
});
