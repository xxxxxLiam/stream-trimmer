---
name: whats-new-patches-fold
description: What's new lists one entry per minor; patches fold into it; a test enforces the reference layout
metadata:
  type: feedback
  modified: 2026-11-25T14:20:10.893Z
---

Liam (25 Nov 2026): patch releases fold into their minor. 19.2.0 and 19.2.1 are ONE "Version 19.2" section (key "19.2" in clipr src/whats-new.json, downloads from the newest patch). When 19.3 ships it becomes the main entry and 19.2 becomes one row in the list. build-pages.py groups the feed by minor.

**Why:** he wants the newest minor to carry the full reference design, and patches are not separate releases to him.

**How to apply:** when a patch ships, edit the minor's entry (add changes, maybe a shot); do not add a patch entry. Every entry must pass the "run 9 reference spec" check in tests/site.cjs (hero, split, split-flip with glow, two cards, real shots). Reference: design/whats-new-reference.png. See [[whats-new-reference-template]].
