# Migration notes (2026-12-02)

## What was moved (all text, into this repo's `docs/`)
- Project instructions, verbatim: `start/project-instructions.md`.
- Memory: 33 files plus index, as-is: `memory/`.
- Plans, briefs, handoffs, restructure, audit runs 1 to 4 (text), website handoff text, design text/SVG/JSON: see `start/index.md`.
- Thread summaries: `threads/`.
- The numbers (files copied, parts split) are in the report posted to Liam and the commit message.

## Old path to new path
The instructions and memory still use the old project-folder paths because they were copied unchanged for re-import. Translate with this table (old paths were under `/mnt/project-files/`):

| Old | New |
|---|---|
| `plans/*.md` | `docs/plans/*.md` (split files: `docs/plans/<name>/index.md`) |
| `briefs/*.md`, `briefs/renderer-rebuild/` | `docs/briefs/` |
| `handoffs/*.md` | `docs/handoffs/` |
| `restructure/*.md` | `docs/restructure/` |
| `audit/**/*.md` | `docs/audit/**` (`areas/A.md` is `areas/area-a.md`) |
| `website-handoff/*.md` | `docs/website/` |
| `design/*` (logo, lockup, prompt) | `docs/design/` |
| `reports/engine-storyboard-check.md` | `docs/audit/storyboard-check-report.md` |
| `tools/clipr-cleanup/README.md` | `docs/briefs/cleanup-readme.md` |

Inside the copied docs (not memory, not the instructions file) paths were rewritten to the new locations. A search for old paths of copied files afterwards found none. Paths to files that were left out (proof screenshots, uploads, design PNGs) are unchanged and now point to nothing in the repo.

## Left out, and why
- Not exported at all: secrets (none found in text files; a full-folder scan of the 679 MB is the only check I could run, see report), tokens, `.env` values.
- Binaries and media, to move by hand or to other storage:
  - `mentor_vault.db` (143 MB), mentor lessons database cited by the design procedure.
  - `Screen Recording 2026-11-25 at 06.30.51.mov` (38 MB).
  - `uploads/hearth/` (89 files, 120 MB, mostly PNG, plus 2 PDF, 2 video, 2 HTML).
  - `audit/` proof files (about 1,900 PNG, TXT, CJS, FCPXML files, 77 MB).
  - `design/` PNG boards (about 2,500 files, 217 MB), including `whats-new-reference.png`, which the Website thread needs.
  - `website-handoff/` PNGs, run folders with built site files and zips, and two git bundles (`clipr-main-before-rewrite.bundle`, `clipr-main-rewritten.bundle`).
  - `briefs/captions-samples/Info.fcpxml` (21 MB), `restructure/baseline-tests.txt` (148 KB), `restructure/Electron App File Structure Guide.pdf` (230 KB), `screenshots/`, `parity/`.
- `tim-gabe-lessons.md` is referenced by the instructions but was not in the project folder. It may live in the old account's files or inside `mentor_vault.db`; check before the first design.
- Duplicates dropped (same checksum): `website-handoff/run3/src/notices.md` and `run4/src/notices.md` (same as `third-party-notices.md`), `run4/src/LICENSE.txt` (same as run3).
- Personal data: no customer records. The only email address found is `noreply@anthropic.com` in a commit-trailer example.

## Recreate on the new account
1. Create the project; connect GitHub and give it `xxxxxLiam/stream-trimmer` and `xxxxxLiam/clipr`.
2. Paste the text of `start/project-instructions.md` (below the rule) into the project's custom instructions.
3. Import memory: give each file in `memory/` to the new project's memory with its `name` and `description` (or use the memory import skill); keep `MEMORY.md` as the index. Memory is shared team memory in `team/silo`; do not store secrets.
4. Copy the binaries listed above into the new project's files by hand, at least `mentor_vault.db`, `design/whats-new-reference.png` and the `plans/` folder (as `docs/plans/` in the repo already).
5. Environments: the old project used a cloud environment named `stream-trimmer` ("lets the audit load real video info and transcripts"). Recreate an equivalent; note YouTube is unreachable from cloud sessions under the default network policy. After `npm ci`, run `node node_modules/electron/install.js` once (CLAUDE.md).
6. Connectors: none were connected (Gmail, Google Calendar, Google Drive were listed but not connected). No scheduled tasks existed.
7. Artifacts, republish by hand if wanted: Clipr — Desktop App canvas (https://claude.ai/artifact/VuuUUNgtz1jLCnsi641XWY), "Landing page copy and conversion audit 2" (https://claude.ai/artifact/53Q2kMAtqaEPariTFD36Bj), "Clipr landing page audit" (https://claude.ai/artifact/5Ai8iU8GczVorsdYEbcG8f). Their content is not in this repo; the canvas JSON snapshots in `design/` are the closest text copy. These links stop working for the new account.
8. Thread history is not exported beyond `threads/`. The old chats stay readable only on the old account.

## Could not be exported
- Artifact bodies (canvas, two audit pages), thread transcripts, decision-card history, and anything stored only in the old account's settings.
- Secret values (names only): the crash-relay Cloudflare worker has its own dashboard settings (`MIN_VERSION`, see memory `MEMORY.md`). Nothing else is known.

## Open work to carry over
See `threads/index.md` and `memory/MEMORY.md`: What's new entries waiting on Mac screenshots, `rebuild/canvas` unreleased work, Mac-only checks (`plans/mac-test-list.md`), Release and Website threads blocked on Liam.
