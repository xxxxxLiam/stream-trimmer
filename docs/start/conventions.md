# Conventions for docs/

- Folders: one or two words, lowercase kebab-case.
- Files: `topic-kind.md`, lowercase kebab-case (`bank-import-format.md`, `engine-captions-to-final-cut.md`). Snapshots end in `-YYYY-MM-DD` (`canvas-snapshot-2026-11-24.json`).
- Renames made in the export: `README.md` became `<folder>-readme.md`, `STEPS.md` became `<run>-steps.md`, audit `A.md` became `area-a.md` or `verify-a.md`, `HELPER-BRIEF.md` became `helper-brief.md`.
- Split files: `<name>/index.md` plus `NN-<first-heading>.md` parts, each about 13 KB or less. Parts are exact slices of the original, never edited.
- Text only. No binaries, screenshots, videos or databases.
- Memory files keep the frontmatter format `name / description / metadata.type` and link with `[[name]]`.
- Project rules that still apply: CLAUDE.md in the repo root wins; commits that must not ship carry `[skip release]`; never push to main.
