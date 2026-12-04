/**
 * File: CaptionsTab.test.tsx
 * Path: src/renderer/src/features/captions/components/CaptionsTab.test.tsx
 * Description: The Captions tab (canvas 03.8.4): style cards two across on real words, "+ Your own", the picked
 *   card, Letters and Words steppers with their ends, the note naming the campaign, one red sentence for a bad
 *   file, keys across the cards, and that it sits second in the right panel. The Final Cut page no longer holds
 *   the caption look.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import CaptionsTab, { type CaptionsTabProps } from "./CaptionsTab";
import { captionCards, GLOW_STYLE_ID, PURPLE_STYLE_ID } from "../../../shared/utils/captionStyles";
import { captionPreviewStyle } from "../utils/captionPreviewStyle";
import { normalizeLayout } from "../../../modules/layout/utils/panelLayout";
import type { PanelDefinition } from "../../../modules/layout/utils/panelRegistry";

const noop = () => {};
const base: CaptionsTabProps = {
  hasCampaign: true,
  campaignName: "Acme",
  cards: captionCards([]),
  cardLooks: { [GLOW_STYLE_ID]: captionPreviewStyle(GLOW_STYLE_ID, []), [PURPLE_STYLE_ID]: captionPreviewStyle(PURPLE_STYLE_ID, []) },
  pickedId: null,
  sample: "the honest",
  chars: 16,
  words: 3,
  problem: "",
  inputRef: { current: null },
  onPick: noop,
  onYourOwn: noop,
  onFile: noop,
  onChars: noop,
  onWords: noop,
  autoCaption: { phase: "idle" },
  folderChosen: true,
  onAutoCaptionContinue: noop,
  onAutoCaptionFolder: noop,
  onAutoCaptionShow: noop,
  onAutoCaptionDismiss: noop,
  onAutoCaptionPick: noop,
  onAutoCaptionPickFinalCut: noop,
  onAutoCaptionDrop: noop,
};
const html = (p: Partial<CaptionsTabProps>) => renderToStaticMarkup(<CaptionsTab {...base} {...p} />);
const read = (f: string) => readFileSync(join(process.cwd(), "src/renderer/src", f), "utf8");

test("two cards across: Glow Caption on the open video's words, and + Your own", () => {
  const h = html({});
  assert.match(h, /grid-cols-2/);
  assert.match(h, /role="radio" aria-checked="false"[^>]*>[^]*?the honest[^]*?Glow Caption/);
  assert.match(h, /\+ Your own/);
});

test("Liam, 4 Dec: Glow Caption's own card actually shows its glow, and Purple Caption's own card shows its purple text on its own background plate - not the same generic look for both", () => {
  const h = html({});
  const styleBefore = (name: string) => {
    const m = new RegExp(`style="([^"]*)"[^>]*>the honest</span><span[^>]*>${name}`).exec(h);
    assert.ok(m, `expected a style attribute right before "${name}"`);
    return m![1];
  };
  const glow = styleBefore("Glow Caption");
  assert.match(glow, /color:#FFFFFF/);
  assert.match(glow, /font-family:Avenir Next Condensed Medium/);
  assert.match(glow, /text-shadow:0 0 10px #000000, 0 0 3px #000000, 0 0px 10px #000000/);
  assert.doesNotMatch(glow, /background-color/);

  const purple = styleBefore("Purple Caption");
  assert.match(purple, /color:#7A3D88/);
  assert.match(purple, /font-family:Avenir Next Condensed Bold/);
  assert.match(purple, /text-transform:uppercase/);
  assert.match(purple, /background-color:rgba\(255, 255, 255, 1\)/);
  assert.doesNotMatch(purple, /text-shadow/, "Purple Caption really has no glow/outline/shadow of its own");
  assert.notEqual(glow, purple, "the two cards must not render identically");
});

test("the picked card is ticked and uploaded styles follow the two built-in looks", () => {
  const h = html({ cards: captionCards([{ id: "c-1", name: "Neon" }]), pickedId: "c-1" });
  assert.equal((h.match(/role="radio"/g) ?? []).length, 3);
  assert.match(h, /aria-checked="true"[^>]*class="[^"]*border-ice[^"]*"[^>]*>[^]*?Neon/);
  assert.match(html({ pickedId: GLOW_STYLE_ID }), /aria-checked="true"[^>]*>[^]*?Glow Caption/);
});

test("Letters 16 and Words 3, ends grey out, and the note names the campaign", () => {
  const h = html({});
  assert.match(h, /aria-label="Letters per caption"[^>]*>16</);
  assert.match(h, /aria-label="Words per caption"[^>]*>3</);
  assert.match(h, /Three words, a 4th and 5th only while they fit the letters\. Used in the finished video and in Final Cut, for Acme\./);
  const lo = html({ chars: 6, words: 1 });
  assert.match(lo, /aria-label="Fewer letters"[^>]*aria-disabled="true"/);
  assert.match(lo, /aria-label="Fewer words"[^>]*aria-disabled="true"/);
  const hi = html({ chars: 40, words: 6 });
  assert.match(hi, /aria-label="More letters"[^>]*aria-disabled="true"/);
  assert.match(hi, /aria-label="More words"[^>]*aria-disabled="true"/);
});

test("a bad file is one red sentence; with no campaign the tab says so and shows no controls", () => {
  assert.match(html({ problem: "No caption title was found in that export." }), /role="alert" class="m-\[0px\] text-meta text-error"/);
  assert.doesNotMatch(html({ problem: "x" }), /bg-error/);
  const none = html({ hasCampaign: false });
  assert.match(none, /Open a campaign to choose how its captions look\./);
  assert.doesNotMatch(none, /radiogroup|Letters/);
});

test("keys: arrows move across the cards and the cards are real buttons (Enter or Space picks)", () => {
  const src = read("features/captions/components/CaptionsTab.tsx");
  assert.match(src, /ArrowRight: 1, ArrowDown: 2, ArrowLeft: -1, ArrowUp: -2/);
  assert.match(src, /to\.focus\(\)/);
  assert.match(html({}), /<button type="button" role="radio"/);
});

test("Captions is the second tab of the right panel, and the controller writes the pick and the limits to the campaign", () => {
  const panels = read("features/clips/panels.tsx");
  assert.ok(panels.indexOf('id: "export"') < panels.indexOf('id: "captions"') && panels.indexOf('id: "captions"') < panels.indexOf('id: "history"'));
  const ctl = read("features/captions/hooks/useCaptionsController.ts");
  assert.match(ctl, /update\(active\.id, \{ captionStyleId: id \}\)/);
  assert.match(ctl, /update\(active\.id, \{ captionChars: clampChars\(n\) \}\)/);
  assert.match(ctl, /update\(active\.id, \{ captionWords: clampWords\(n\) \}\)/);
});

test("a layout saved before the Captions tab gets it between Export and History", () => {
  const C = () => null;
  const defs: PanelDefinition[] = [
    { id: "export", title: "Export", group: "right", component: C },
    { id: "captions", title: "Captions", group: "right", component: C },
    { id: "history", title: "History", group: "right", component: C },
  ];
  const old = { groups: { left: { tabs: [], active: null }, centre: { tabs: [], active: null }, right: { tabs: ["export", "history"], active: "export" } }, known: ["export", "history"] };
  assert.deepEqual(normalizeLayout(old, defs).groups.right.tabs, ["export", "captions", "history"]);
});

test("the Final Cut page no longer holds the caption look: its Captions row, style list and limits are gone", () => {
  assert.ok(!existsSync(join(process.cwd(), "src/renderer/src/features/settings/components/FinalCutCaptions.tsx")));
  assert.ok(!existsSync(join(process.cwd(), "src/renderer/src/features/settings/hooks/useFinalCutCaptions.ts")));
  assert.doesNotMatch(read("features/settings/components/SettingsEditor.tsx"), /Captions/);
});

test("Auto-caption a video… is in the panel header's ⋯ menu, not in a second ⋯ in the body; the body only shows the running step", () => {
  const h = html({});
  assert.doesNotMatch(h, /Captions menu|aria-haspopup/);
  const tab = read("features/captions/components/CaptionsTab.tsx");
  assert.doesNotMatch(tab, /PopoverMenu|ThreeDots/);
  const panel = read("features/captions/components/CaptionsPanel.tsx");
  assert.match(panel, /key: "auto-caption", label: "Auto-caption a video…"[\s\S]{0,80}onSelect: c\.onAutoCaptionPick/);
  assert.match(read("modules/layout/components/PanelGroup.tsx"), /usePanelMenuFor\(activeDef\?\.id\)[\s\S]*\.\.\.panelItems/);
  const busy = html({ autoCaption: { phase: "running", fileName: "a.mp4", step: 1 } });
  assert.match(busy, /Timing words · step 2 of 4/);
  assert.match(busy, /role="progressbar"/);
  assert.doesNotMatch(html({}), /Timing words/);
});

test("a dropped MP4/MOV runs auto-caption; a dropped .xml does not", () => {
  const src = read("features/captions/components/CaptionsTab.tsx");
  assert.match(src, /AUTO_CAPTION_EXTENSIONS = new Set\(\[".mp4", ".mov"\]\)/);
  assert.match(src, /onAutoCaptionDrop/);
});

test("the Look line on the Auto-edit page opens this tab and closes Settings", () => {
  assert.match(read("routes/App.tsx"), /onOpenCaptions=\{\(\) => \{\s*closeSettings\(\);\s*openPanelById\("captions"\);\s*\}\}/);
  assert.match(read("features/settings/components/SettingsDrawer.tsx"), /onOpenLook=\{onOpenCaptions\}/);
});

test("auto-caption: done shows the file and Show in Finder; failed is error text; no folder prompts", () => {
  const done = html({ autoCaption: { phase: "done", fileName: "a captioned.mp4", outputPath: "/x/a captioned.mp4" } });
  assert.match(done, /a captioned\.mp4/);
  assert.match(done, /Show in Finder/);
  const bad = html({ autoCaption: { phase: "failed", fileName: "a.mp4", message: "No words." } });
  assert.match(bad, /role="alert" class="m-\[0px\] text-meta text-error">\s*No words\./);
  const wait = html({ folderChosen: false, autoCaption: { phase: "needsFolder", filePath: "/v/a.mp4", fileName: "a.mp4" } });
  assert.match(wait, /Choose the folder/);
  assert.match(html({ folderChosen: true, autoCaption: { phase: "needsFolder", filePath: "/v/a.mp4", fileName: "a.mp4" } }), /Caption this video/);
});

test("Liam 4 Dec: a second ⋯ item auto-captions for Final Cut (.srt only, no re-rendered video) alongside the burned-video one", () => {
  const panel = read("features/captions/components/CaptionsPanel.tsx");
  assert.match(panel, /key: "auto-caption-fcp", label: "Auto-caption a video for Final Cut…"[\s\S]{0,80}onSelect: c\.onAutoCaptionPickFinalCut/);
});

test("auto-caption done for a Final Cut run (mode: \"finalcut\") says to import into Final Cut, not that a video was captioned", () => {
  const fcpDone = html({ autoCaption: { phase: "done", fileName: "a.srt", outputPath: "/x/a.srt", mode: "finalcut" } });
  assert.match(fcpDone, /Captions saved[\s\S]{0,80}Final Cut/);
  assert.doesNotMatch(fcpDone, /Captioned video saved/);
  const burnDone = html({ autoCaption: { phase: "done", fileName: "a captioned.mp4", outputPath: "/x/a captioned.mp4" } });
  assert.match(burnDone, /Captioned video saved/);
});
