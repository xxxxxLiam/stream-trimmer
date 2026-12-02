---
name: next-release-v20-major
description: v20.0.0 (PO-token/bgutil, sign-in prompt, retry fixes) shipped 26 Nov as a PRE-RELEASE for Liam's own testing; how it was cut
metadata:
  type: project
  modified: 2026-11-26T13:21:14.547Z
---

On 2026-11-26 Liam said the PO-token / bgutil download-quality work (Engine PR #289 and follow-ups, plus the sign-in prompt and retry fixes #285 to #288) "would constitute a major release". Plan: ship as v20.0.0, not a patch or minor.

**Why:** Liam's call on the size of the change. Latest shipped before it: v19.6.1 (hardened build, Please update gate, drive-not-connected fix).
**How to apply:** when it is ready, put `[major]` in the release PR merge title (detectBump reads it; see [[release-version-bump]]) and check the number is 20.0.0 afterwards. It needs Liam's explicit word (his tap or cited message) before merging; Engine says when it is ready. Also from 19.6: the min-version gate does nothing until Liam sets MIN_VERSION in Cloudflare, and old public installers still need his one-line gh delete command (my GitHub access can't delete release assets).

**Shipped 26 Nov:** v20.0.0 was published as a pre-release (not latest) so auto-update and releases/latest keep offering 19.6.1. Method: merge canvas to main with `[skip release]` in the title, then run the Release workflow by hand (workflow_dispatch inputs bump=major, prerelease=true; `mcp__github__actions_run_trigger` can start it). Each OS build vendors the PO token provider (non-fatal step). To promote it for everyone later: edit the release on clipr to un-mark pre-release and set latest (or cut the next release normally).
