---
name: release-version-bump
description: How the release version is chosen (detectBump reads subjects since the last "Release v" commit) and the v14-v19 runaway-major bug
metadata:
  type: project
  modified: 2026-11-25T11:06:59.488Z
---

The release workflow picks patch/minor/major with `scripts/detectBump.cjs`, from commit SUBJECTS since the previous `Release vN` commit. Default is patch; `[minor]` / `[major]` as a whole token in a subject, `feat:` / `type!:`, or a real `BREAKING CHANGE:` footer in a body raises it. Putting `[minor]` in the merge-commit title of the rebuild/canvas -> main PR is the way to ask for a minor.

**Why:** old v3.x tags still exist in stream-trimmer, and the script used `git describe --tags` (v3.3.0) over the Release commit, so old BREAKING CHANGE footers made every release v15 to v19.0.0 a major. Liam was angry that it kept happening (2026-11-25). Fixed so the last Release commit wins over any tag, with a test that rebuilds the stale-tag case (19.0.1 for a fix, 19.1.0 for [minor]).

**How to apply:** after any release, check the number matches the intent. Never rely on tags here. Release workflow itself was left unchanged (see [[github-actions-policy]]).
