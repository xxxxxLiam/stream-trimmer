---
name: whats-new-reference-template
description: Liam's standing reference layout for every What's new website entry (release-notes screenshot), and how entries are built
metadata:
  type: feedback
  modified: 2026-11-25T13:29:08.889Z
---

Liam (25 Nov 2026, 13:28 SAST): the release-notes reference image he sent is the standing template for ALL future What's new website updates. Saved at /mnt/project-files/design/whats-new-reference.png (a dark release-notes page: date chip, "Release notes" title with version badge, intro, chip links, then numbered sections, each a different component: hero window screenshot with glow behind it, split copy beside a framed screenshot with an eyebrow label, a two-card grid with captions, soft dividers). He disliked flat illustrations and plain row-by-row sections (v19.0.0 first version) and a raw commit-line fallback.

**Why:** an entry that is only text rows, or a version with no entry (the page then shows cleaned commit lines), reads as unprofessional to him.

**How to apply:** for every release, add an entry to clipr `src/whats-new.json` with 3 `highlights` (layout hero / split / split-flip, `shot`, `w`, `h`, `alt`, `eyebrow`, `caption`, optional `glow`), 2 `cards`, and `changes` (each text 140 characters or less, plain words). Screenshots are real app captures: build stream-trimmer (`npx vite build && node scripts/build-server.cjs && node scripts/build-main.cjs`), run `xvfb-run` with a script using `withApp` from scripts/parity/parity.cjs and the audit fixtures (Preview for the full workspace with fake player; patch audit/harness/app.cjs launchApp env `CLIPR_SKIP_START_FRESH: ""` for the Start fresh dialog), crop, save WebP into clipr `docs/whats-new/`. Sample data only; YouTube is unreachable. Show Liam the full-page render before merging, then squash-merge on his word. See [[website-handoff-delivery]].
