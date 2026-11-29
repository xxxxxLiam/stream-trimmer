/**
 * File: sessionPhase.test.ts
 * Path: src/main/features/engine/services/download/sessionPhase.test.ts
 * Description: Liam, 29 Nov: signing in is only for gated videos, so a full-quality MP4 with no session at all is not
 *   refused (it used to answer 401 "Connect YouTube").
 */
import assert from "node:assert/strict";
import test from "node:test";
import { verifySession } from "./sessionPhase";

function ctx(over: Record<string, unknown>) {
  const sent: { status?: number; body?: unknown } = {};
  const res = { status(n: number) { sent.status = n; return this; }, json(b: unknown) { sent.body = b; return this; } };
  return {
    sent,
    ctx: { res, format: "mp4", quality: "1080", isYouTube: true, cookieOptions: {}, cookieMode: "none", job: { cancelled: false }, trackChild() {}, diag: () => ({}), sendCancelled() {}, ...over } as never,
  };
}

test("a 1080p MP4 with no session at all goes ahead signed out: no 401", async () => {
  const { ctx: c, sent } = ctx({});
  assert.equal(await verifySession(c), false);
  assert.equal(sent.status, undefined);
});

test("best quality with no session also goes ahead", async () => {
  const { ctx: c, sent } = ctx({ quality: "best" });
  assert.equal(await verifySession(c), false);
  assert.equal(sent.status, undefined);
});
