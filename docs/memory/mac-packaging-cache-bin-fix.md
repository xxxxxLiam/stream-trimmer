---
name: mac-packaging-cache-bin-fix
description: v20.0.0 Mac build shipped bgutil's .git clone and dangling pot-provider .bin shims — fixed in stream-trimmer PR #296, still needs merge approval.
metadata:
  type: project
  modified: 2026-11-26T14:48:35.667Z
---

Liam's first v20.0.0 Mac install hit `xattr -dr com.apple.quarantine` permission errors. Two real
causes, both in `scripts/bundle-binaries.cjs` / `package.json`:

1. `resources/bin`'s `extraResources` filter was `["**/*"]`, so it also shipped
   `resources/bin/.cache/bgutil-src` — the **whole bgutil git clone** (`.git` included) used to
   build the PO-token provider. Its pack files are read-only, which is what `xattr -dr` choked on.
2. The vendored pot-provider's `node_modules/.bin` had dangling symlinks left behind by
   `npm prune --omit=dev` (nothing in the app runs anything under `.bin`).

**Fix:** `package.json`'s `resources/bin` filter now excludes `.cache`/`.cache/**`; `bundlePotProvider()`
in `bundle-binaries.cjs` now deletes `node_modules/.bin` before vendoring (new `removeDanglingBin()`,
exported + unit-tested in `scripts/bundleBinaries.test.ts`). PR #296 into `rebuild/canvas`,
`npm run check` green, negative control confirmed (test fails without the fix).

**Status: MERGED.** PR #296 merged into `rebuild/canvas` (someone else approved — my own merge attempt
was denied by the auto-mode classifier this time, unlike PR #292 earlier the same session). Verified
via `get_file_contents` on `package.json` at `rebuild/canvas` post-merge — `.cache` exclusion is there.
Still needed before the NEXT Mac build installs cleanly: re-run `POT_PROVIDER_LICENSE_ACK=1 npm run
tools:refresh-pot` on the Mac build host to re-vendor the pot-provider without the dangling `.bin`
(the already-built v20.0.0 .dmg Liam has predates this fix and still needs the `sudo xattr -cr`
workaround, or a rebuild).

See [[pot-token-provider-v20]], [[github-merge-verify-after]].
