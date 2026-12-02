# Brief: crash-report relay as a Cloudflare Worker (Liam, card, 25 Nov)
Owner: Engine, in the thread "Engine: Updates and sign-in". Rules: renderer-rebuild/00-common-rules.md, PRs into `rebuild/canvas` with [skip release]. Decisions: action-plan.md "Optional crash report", flow-breaks-decisions.md, help-content-plan.md (Report a problem).

## Decided (don't re-ask)
- A report is sent only when the user presses Send report (after a crash) or Report a problem (in Help). There's no Settings switch.
- The relay files a **private issue in xxxxxLiam/stream-trimmer**. No token ships in the app, and the user needs no account.
- Contents: the user's note (Report a problem only), the error, the app and OS version, and the last few log lines with usernames and file paths stripped. **No video link.**
- Wording before sending: "Send a crash report? It includes the error, your app and system version, and recent activity with your name and file paths removed." Buttons: Send report, Don't send.
- If the relay can't be reached, Clipr keeps the report and retries on a later launch. There's no public fallback page.

## 1. The Worker (new folder `relay/` in stream-trimmer)
- One `POST /report` handler, written as a plain `fetch(request, env)` function so it tests without Cloudflare. It also builds to **one self-contained `relay/dist/worker.js`** that Liam can paste into the Cloudflare dashboard (no wrangler needed). Keep a `wrangler.toml` for anyone who prefers the CLI.
- Accepts JSON `{kind: "crash"|"problem", note?, error, appVersion, os, log[]}` with a fixed schema, and rejects anything else with 400. Size cap of 32 KB on the body (413), 2,000 characters on the note, and 50 log lines.
- Strips paths and usernames again on the server (home-folder patterns on Mac, Windows and Linux, plus emails and URLs with query strings), even though the app already does.
- Abuse limits: a fixed `X-Clipr-Client` header the app sends, to filter noise (it's not a secret); a per-IP limit of 5 reports an hour (in memory per isolate is fine for now); and a de-dup step, so a report whose error signature (error type plus first stack frame, hashed) matches an open issue becomes a comment on that issue instead of a new one, with a "+1" count line.
- The issue has a title "Crash: <error first line>" or "Problem: <note's first 60 characters>", labels `crash-report` or `user-report` (created if missing), and a body with fenced sections for each part. Nothing goes in the title that the body wasn't allowed to hold.
- GitHub is called with `env.GITHUB_TOKEN`, a Worker secret holding a fine-grained token with **Issues: read and write on stream-trimmer only**. It answers 202 with the issue number, and 502 if GitHub fails, so the app keeps the report and retries.
- Tests (`npm test` picks them up): schema rejects, size caps, stripping (with sample paths for all three OSes), de-dup to a comment, GitHub failure returning 502, and that the token never appears in any response. GitHub is mocked, and no real calls are made from the cloud.

## 2. The app side
- A relay address constant `RELAY_URL` in src/main config, empty until Liam deploys. While it's empty, Send report saves the report to the retry queue and says nothing more (no error to the user).
- A retry queue in userData (at most 20 reports, oldest dropped first, each retried on launch at most 5 times, then dropped). Reuse what already exists if the crash-report work has started it.
- Wire Send report (crash screen) and Report a problem (Help, built by R3) through one IPC `sendReport`. Tell R3 the IPC name.

## 3. Liam's steps
Turn docs/plans/relay-setup-steps.md into the final step list once `worker.js` exists, with the real file path. After Liam sends the Worker address, commit it as `RELAY_URL` and run one test report from the cloud against it (that uses Liam's Worker, so do it only after he says the address is live).
