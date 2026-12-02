---
name: pot-token-provider-v20
description: v20.0.0 PO-token-provider feature (anonymous >360p downloads) — architecture and open risk.
metadata:
  type: project
  modified: 2026-11-26T13:49:29.410Z
---

Shipped in v20.0.0: bgutil-ytdlp-pot-provider (GPL-3.0) runs as a separate child-process PO token
provider so yt-dlp's `mweb` client gets better-than-360p formats anonymously. Code:
`src/main/features/engine/services/download/potTokenProvider.ts`, wired into `ytdlpOptions.ts`/
`downloadService.ts`. Vendored via `POT_PROVIDER_LICENSE_ACK=1 npm run tools:refresh-pot`
(`scripts/bundle-binaries.cjs --pot`) into gitignored `resources/pot-provider/` — **must run
separately on each platform** (win/mac/linux) because of a native `canvas` dependency; the vendored
folder does not work copied between platforms. Only verified end-to-end on Linux from a cloud
session (clone, build, start, real `/ping` response) — never against real YouTube, never on
Windows/Mac. Doc: `docs/pot-provider.md`.

**Why:** Liam's contradiction ("same video is 1080p anonymous on a free online tool, 360p in my own
app") traced to missing PO tokens + a stale client ladder, not sign-in.
**How to apply:** quality/availability complaints after this ships — check whether the provider
actually started (silent no-op if not vendored on that platform) before assuming a YouTube-side or
sign-in cause.

**Open risk:** licence clearance was Liam's own call (separate-subprocess + public source/notice in
clipr#26 satisfies GPL-3.0 copyleft), not a lawyer's. The DMCA/anti-circumvention question (shipping
a tool that defeats YouTube's bot-check) is separate and nobody has gotten a lawyer's read on it.

See [[github-merge-verify-after]] and [[download-queue-deferred]].
