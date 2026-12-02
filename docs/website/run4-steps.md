# Run 4: own site pages, sticky header, readable headers, redesigned What's new (includes run 3)

## Easiest: one command (Mac Terminal)
1. Download `clipr-site-handoff.zip` and `deploy-clipr-site.sh` from the chat into `~/Downloads`.
2. Run: `bash ~/Downloads/deploy-clipr-site.sh`
   (your clone is assumed at `~/clipr`; if it is elsewhere: `CLONE=~/path/to/clipr bash ~/Downloads/deploy-clipr-site.sh`)
It copies the files into place, runs `node tests/site.cjs`, and only if every check passes commits (no co-author lines) and pushes. Reuse it for future handoffs.

## By hand (same result)

Copy, keeping the paths (everything is relative to this `run3/` folder):
- `index.html` -> `index.html`
- `download/`, `whats-new/`, `licence/`, `notices/`, `privacy/` -> same names at the repo root (new folders, each holds one `index.html`)
- `src/` -> `src/` (new: `LICENSE.txt` and `notices.md`, the text the Licence and Notices pages are built from)
- `src/whats-new.json` is part of `src/`; keep it up to date for each release
- `scripts/build-pages.py` -> `scripts/build-pages.py` (new)
- `tests/site.cjs` -> `tests/site.cjs`

Do not copy: `mock/`, `preview-*.png`, this file.

Then:
1. `node tests/site.cjs` should print "all checks passed".
2. Commit message suggestion: "Website: own pages for download, what's new, licence, notices and privacy". No co-author lines.

What changed:
- Every link that went to GitHub for a page now goes to its own page: All releases -> /download/, release notes -> /whats-new/, Licence -> /licence/, Third-party notices -> /notices/, Privacy -> /privacy/. The Download buttons still serve the release installers; with JavaScript off they go to /download/.
- Same nav (How it works, What's new, Install help), footer and credit on every page. Pages use layout C: Frost grain hero with key facts, then a narrow reading column.
- What's new is redesigned (layout B, with ideas from your reference video): the newest version gets a card with a one-line intro, jump pills, three numbered highlight tiles and a "Smaller updates" list; earlier versions fold into rows. The plain-language notes live in `src/whats-new.json`; add an entry per release (a version without one falls back to the cleaned release list).
- The grain header on all new pages keeps the bright band below the text, and a check measures at least 4.5:1 contrast on the real pixels.
- The header is sticky on every page: it stays at the top of the screen while you scroll, and in-page links stop below it.
- The closing section's empty gap above the ticker is 96px (48px on tablet and phone), steps of the 4px scale.
- The closing section is no longer an inset rounded card. It is as wide as the hero and flush with the column edges (no padding, no rounded corners).
- Download and What's new read the public release list in the browser. What's new hides drafts, strips "[skip release]" and drops refactor/chore/test lines, and folds long lists behind "Show more".

Keeping the pages in step: they are generated from index.html so the style, nav, footer and closing section never drift. After you change any of those in index.html, run `python3 scripts/build-pages.py` and commit the result. The site.cjs check fails if you forget.

Things for you to decide:
- The Licence text still ends "open an issue at https://github.com/xxxxxLiam/clipr/issues", and Third-party notices has two "open an issue" lines. I left your legal wording alone, so these are the only GitHub page links left. Change the wording in `src/` (and LICENSE / THIRD-PARTY-NOTICES.md) if you want them gone.
- The Privacy page is new text written from what the README says (nothing uploaded, cookies.txt stays local, reports only on Send report). Please read it before you commit.
- Footer credit stays "Proudly developed by IDK Solutions" until you confirm Haiku [IDK] Solutions is a different name.
- Not verified: the live release list against the real GitHub feed (the checks use a stand-in feed). Everything else was run in a copy of your repo with all checks passing.
