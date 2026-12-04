import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import SymbolsWindow from "./SymbolsWindow";
import { SYMBOL_GROUPS } from "../../handoff/utils/symbols";

test("the Symbols window has three tabs and opens on Symbols with its glyphs", () => {
  const html = renderToStaticMarkup(createElement(SymbolsWindow));
  for (const t of ["Symbols", "Honorifics", "Phrases"]) assert.ok(html.includes(`>${t}<`), `tab ${t}`);
  assert.ok(html.includes('aria-selected="true"') && html.indexOf('aria-selected="true"') < html.indexOf(">Honorifics<"));
  const first = SYMBOL_GROUPS.find((g) => g.id === "symbols")!.entries[0];
  assert.ok(html.includes(`title="${first.name}"`));
  const phrase = SYMBOL_GROUPS.find((g) => g.id === "phrases")!.entries[0];
  assert.ok(!html.includes(`title="${phrase.name}"`), "phrases are on their own tab");
});

const tabHtml = (initialTab: string) => renderToStaticMarkup(createElement(SymbolsWindow, { initialTab }));
const textOf = (html: string) => html.replace(/<[^>]*>/g, "|").replace(/&#x27;/g, "'");

test("Liam 29 Nov: an honorific or phrase row says its words once, not twice in two cases", () => {
  for (const [tab, id] of [["honorifics", "honorifics"], ["phrases", "phrases"]] as const) {
    const html = tabHtml(tab);
    const text = textOf(html);
    for (const e of SYMBOL_GROUPS.find((g) => g.id === id)!.entries) {
      const hits = text.split("|").filter((t) => t.trim().toLowerCase() === e.text.toLowerCase());
      assert.equal(hits.length, 1, `${e.name} is written once on the ${tab} tab`);
    }
  }
});

test("every honorific and phrase has its Arabic as a second button that copies the Arabic, read right to left", () => {
  for (const [tab, id] of [["honorifics", "honorifics"], ["phrases", "phrases"]] as const) {
    const html = tabHtml(tab);
    for (const e of SYMBOL_GROUPS.find((g) => g.id === id)!.entries) {
      assert.ok(e.arabicText && /^[؀-ۿ ]+$/.test(e.arabicText), `${e.name} has Arabic script`);
      assert.ok(html.includes(`aria-label="Copy in Arabic: ${e.name.replace(/'/g, "&#x27;")}"`), `${e.name} Arabic button`);
      assert.ok(html.includes(`>${e.arabicText}<`), `${e.name} shows its Arabic`);
    }
    assert.ok(html.includes('dir="rtl"') && html.includes('lang="ar"'));
  }
});

test("the known Arabic forms are exact", () => {
  const all = SYMBOL_GROUPS.flatMap((g) => g.entries);
  const ar = (t: string) => all.find((e) => e.text === t)!.arabicText;
  assert.equal(ar("sallallahu alayhi wa sallam"), "صلى الله عليه وسلم");
  assert.equal(ar("radiyallahu anhu"), "رضي الله عنه");
  assert.equal(ar("Bismillahir Rahmanir Raheem"), "بسم الله الرحمن الرحيم");
  assert.equal(ar("Alhamdulillah"), "الحمد لله");
});


test("the window has a Minimise button that shrinks it to an icon through the main process, and the icon opens it again", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync("src/renderer/src/features/symbols/components/SymbolsWindow.tsx", "utf8");
  assert.match(src, /aria-label="Minimise to an icon"/);
  assert.match(src, /setSymbolsCollapsed\?\.\(next\)/);
  assert.match(src, /aria-label="Open Symbols and phrases"/);
});
