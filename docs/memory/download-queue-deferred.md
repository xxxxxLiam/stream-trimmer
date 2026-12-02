---
name: download-queue-deferred
description: One-download-at-a-time queue (requested 26 Nov) is deferred — it breaks the G-10 concurrent-download audit test; needs deliberate rework, not a quick patch.
metadata:
  type: project
  modified: 2026-11-26T13:49:43.040Z
---

Liam asked (26 Nov) for downloads to be serialized (one yt-dlp download running at a time, others
queue silently, no UI explanation) to avoid IP-based rate-limiting from hammering YouTube.

Building it (wrap `/api/download` in an exclusive FIFO queue) **breaks an existing audit-pinned
test**: `G-10` in `src/main/features/engine/services/download/downloadJobs.test.ts` requires two
downloads to run *concurrently* (starts A, waits for A's yt-dlp pid, starts B, waits for BOTH pids,
cancels A, confirms B is unaffected). Under serialization B never starts while A runs, so the test
times out.

**Why this isn't a quick fix:** G-10's premise ("an identical job running *beside* it finishes") has
to become "an identical job *queued behind* it still runs once its turn comes" — a deliberate test
rewrite, not a patch, and needs someone to confirm that's really the new intended contract before
changing a named audit finding.

**How to apply:** when this comes up again, start from a fresh implementation (the 26 Nov draft in
`/tmp/claude-0/download-queue-followup/` was cloud session scratch and likely did not survive) and
rewrite G-10's assertions deliberately as part of the same PR, not as an afterthought.
