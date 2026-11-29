/**
 * File: FinalCutCaptions.test.tsx
 * Path: src/renderer/src/features/settings/components/FinalCutCaptions.test.tsx
 * Description: The "Captions" row: the switch is off by default and shows nothing else, then a drop zone, a
 *   list of saved styles, the Found line, one red sentence, the two steppers and the example chips; and the
 *   Settings wiring and the settings key.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import FinalCutCaptions, { type FinalCutCaptionsProps } from "./FinalCutCaptions";
import { exampleChips } from "../../../shared/utils/captionStyles";

const base: FinalCutCaptionsProps = {
  on: false,
  saved: [],
  currentId: null,
  found: "",
  problem: "",
  chars: 16,
  words: 3,
  chips: exampleChips(16, 3),
  open: false,
  guide: false,
  inputRef: { current: null },
  onToggle() {},
  onToggleOpen() {},
  onToggleGuide() {},
  onChoose() {},
  onFile() {},
  onPick() {},
  onChars() {},
  onWords() {},
};
const html = (p: Partial<FinalCutCaptionsProps>) => renderToStaticMarkup(<FinalCutCaptions {...base} {...p} />);

test("off: only the Captions switch, unticked", () => {
  const h = html({});
  assert.match(h, /role="switch" aria-checked="false" aria-label="Captions"/);
  assert.doesNotMatch(h, /Characters|Caption style|Example captions/);
});

test("on with no saved style: a drop zone, the steppers at 16 and 3, and the example as chips", () => {
  const h = html({ on: true });
  assert.match(h, /aria-checked="true" aria-label="Captions"/);
  assert.match(h, /Drop your Final Cut export, or choose a file/);
  assert.match(h, /aria-label="Characters per caption"[^>]*>16</);
  assert.match(h, /aria-label="Words per caption"[^>]*>3</);
  assert.match(h, /aria-label="Example captions"/);
  assert.equal((h.match(/rounded-chip/g) ?? []).length, base.chips.length);
});

test("the example follows the numbers it is given", () => {
  const few = html({ on: true, chars: 40, words: 6, chips: exampleChips(40, 6) });
  const many = html({ on: true, chars: 6, words: 1, chips: exampleChips(6, 1) });
  assert.ok((few.match(/rounded-chip/g) ?? []).length < (many.match(/rounded-chip/g) ?? []).length);
});

test("saved styles: the chosen one is named, Found line shows, Upload and No caption style are in the list", () => {
  const saved = [{ id: "c-1", name: "Glow" }, { id: "c-2", name: "Neon" }];
  const closed = html({ on: true, saved, currentId: "c-2", found: "Glow Caption, Avenir" });
  assert.match(closed, />Neon</);
  assert.match(closed, /Found: Glow Caption, Avenir/);
  const open = html({ on: true, saved, currentId: "c-1", open: true });
  assert.match(open, /aria-selected="true"[^>]*>[^]*?Glow/);
  assert.match(open, /No caption style/);
  assert.match(open, /Upload a new caption style…/);
});

test("a bad file is one red sentence, never a fill; the Found line steps aside", () => {
  const h = html({ on: true, found: "x", problem: "No caption title was found in that export." });
  assert.match(h, /role="alert" class="m-\[0px\] text-meta text-error"/);
  assert.doesNotMatch(h, /Found:/);
  assert.doesNotMatch(h, /bg-error/);
});

test("the steppers stop at the ends and say so", () => {
  const lo = html({ on: true, chars: 6, words: 1 });
  assert.match(lo, /aria-label="Fewer characters"[^>]*aria-disabled="true"/);
  assert.match(lo, /aria-label="Fewer words"[^>]*aria-disabled="true"/);
  const hi = html({ on: true, chars: 40, words: 6 });
  assert.match(hi, /aria-label="More characters"[^>]*aria-disabled="true"/);
  assert.match(hi, /aria-label="More words"[^>]*aria-disabled="true"/);
});

test("wired: the page shows it under Timeline, and its settings key is saved", () => {
  const read = (f: string) => readFileSync(join(process.cwd(), f), "utf8");
  const ed = read("src/renderer/src/features/settings/components/SettingsEditor.tsx");
  assert.match(ed, /\{fc\.timeline && <FinalCutTimeline \{\.\.\.fc\.timeline\} \/>\}\s*\{fc\.captions && <FinalCutCaptions \{\.\.\.fc\.captions\} \/>\}/);
  assert.match(read("src/renderer/src/features/settings/components/SettingsDrawer.tsx"), /useFinalCutCaptions\(activeCampaign, c\.campaigns\)/);
  assert.match(read("src/main/features/settings/services/settingsKeys.ts"), /"clipper\.captionStyles"/);
});
