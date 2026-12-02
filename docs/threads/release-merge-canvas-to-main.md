# Release: Merge rebuild/canvas to main

- State on 2026-12-02: blocked (waiting on Liam). Created 2026-11-25, last active 2026-11-29.
- Rule: only Release merges to main and nothing ships without Liam's explicit word. Pushes to main run the release workflow, so commits that must not ship carry `[skip release]`.
- Position on 2026-11-29: `rebuild/canvas` held work unreleased since 20.0.9. The local clone shows main at `Release v20.0.9` with "Release canvas to main" merged, so check GitHub for what is actually released before assuming anything.
- Related memory: `release-version-bump.md`, `github-merge-verify-after.md`, `github-actions-policy.md`.
