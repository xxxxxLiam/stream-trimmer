---
name: github-actions-policy
description: Liam's rule that GitHub Actions run only for releases, never on PRs or ordinary pushes
metadata:
  type: feedback
  modified: 2026-11-23T20:24:49.477Z
---

Don't add or change any GitHub Actions workflow that runs on pull requests or pushes. The only workflow wanted is the release one (stream-trimmer `.github/workflows/release.yml`). Checks and tests run locally (e.g. `npm run check`, `npm test`), not in CI.

**Why:** Liam has a limited Actions minutes budget and doesn't want it spent on every PR (stated 2026-11-23).

**How to apply:** Enforcement goes in local npm scripts. Avoid editing release.yml where possible; if a path it uses moves (e.g. the `npm test` glob, `npx tsc --noEmit`), fix the npm script or config so the workflow keeps working unchanged. See [[release-skip-marker]].
