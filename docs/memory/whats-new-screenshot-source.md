---
name: whats-new-screenshot-source
description: What's new screenshots come from screenshots Liam or the Renderer thread send, not from building the app; glows are turquoise only
metadata:
  type: feedback
  modified: 2026-11-25T19:52:00.546Z
---

Liam (25 Nov 2026, card): for What's new, use real screenshots that he or the Renderer thread send, and crop them. Do not build the stream-trimmer app and capture it each release (the build is the slow part). This replaces the build-and-capture steps in [[whats-new-reference-template]]; ask the Renderer thread (via the coordinator) for the screenshots a release needs.

Same day he said the glows behind mockups must never be cropped and he prefers the turquoise Ice glow; violet, amber and frost glows looked ugly to him. Glow is Ice only, soft, behind only some blocks. See [[whats-new-patches-fold]]: the header shows the newest full version (for example 19.2.7) with Latest, no patch list.

**Why:** speed. Each build-and-capture round cost several minutes.

**How to apply:** when a release ships, list the visuals needed, ask for screenshots, crop to WebP into clipr docs/whats-new/, keep the reference layout and the tests/site.cjs checks.
