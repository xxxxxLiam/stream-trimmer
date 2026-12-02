---
name: patch-cap-ten
description: Liam's rule that patch numbers never reach 10; the release after x.y.9 is x.(y+1).0
metadata:
  type: feedback
---

Liam (26 Nov 2026): "when patch version goes to 10 then push it to the next minor patch number". 19.2.10 shipped before the rule, so the next release is 19.3.0.

**Why:** he doesn't want two-digit patch numbers.

**How to apply:** `scripts/detectBump.cjs` `capPatch` turns a patch bump into a minor when the current package.json patch is 9 or more (reads package.json in the working dir). Tests in scripts/detectBump.test.ts. Check the version after every release ([[release-version-bump]]). What's new folds the new minor in as the top entry ([[whats-new-patches-fold]]).
