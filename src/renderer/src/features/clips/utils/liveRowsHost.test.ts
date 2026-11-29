/**
 * File: liveRowsHost.test.ts
 * Path: src/renderer/src/features/clips/utils/liveRowsHost.test.ts
 * Description: Pins that a clip making in a video you left stays on top of the open video's Export list.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { claimLiveHost, getLiveHost, releaseLiveHost } from "./liveRowsHost";

const el = (n: string) => ({ n }) as unknown as HTMLElement;

test("the open video's panel holds the spot; a late release by a panel that lost it changes nothing", () => {
  const a = el("a");
  const b = el("b");
  claimLiveHost(a);
  assert.equal(getLiveHost(), a);
  claimLiveHost(b); // the tab switched: the new open video claims it first
  releaseLiveHost(a); // the old one's cleanup runs after
  assert.equal(getLiveHost(), b);
  releaseLiveHost(b);
  assert.equal(getLiveHost(), null);
});

test("Liam 29 Nov: the panels of the videos you are not on draw their in-progress rows into the open video's list", () => {
  const panel = readFileSync(new URL("../components/ExportPanel.tsx", import.meta.url), "utf8");
  assert.match(panel, /active \? liveRows : liveHost \? createPortal\(liveRows, liveHost\) : null/);
  assert.match(panel, /claimLiveHost\(el\)/);
  const rows = panel.slice(panel.indexOf("const liveRows = ("), panel.indexOf("return (", panel.indexOf("const liveRows = (")));
  for (const piece of ["<MakingRow kind=\"making\"", "<OfflineRow", "<FailedRow", "kind=\"finished\""]) assert.ok(rows.includes(piece), `${piece} stays in the live rows`);
});
