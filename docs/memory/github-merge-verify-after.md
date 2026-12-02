---
name: github-merge-verify-after
description: After merging a PR via the GitHub tool, read a changed file back from the merged branch before telling anyone it's safe to build from.
metadata:
  type: feedback
  modified: 2026-11-26T13:49:35.198Z
---

`mcp__github__merge_pull_request` can merge an older commit than what was actually pushed to the PR
branch at call time — seen 26 Nov on stream-trimmer PR #289: pushed a fix commit, called merge, but
the merge commit's parent was the prior commit, so the fix silently never shipped. Caught only by
reading the file back from GitHub after merging, not by trusting the push/merge success responses.

**Why:** the push and merge tool calls both reported success; the actual merged content was wrong
anyway. Trusting the response without checking cost real time (a release nearly went out on a
broken build).

**How to apply:** after merging anything non-trivial — and especially right before telling another
thread/person it's safe to build/release from a branch — call `get_file_contents` on at least one
changed file from the merged branch and confirm it actually matches what was pushed.
