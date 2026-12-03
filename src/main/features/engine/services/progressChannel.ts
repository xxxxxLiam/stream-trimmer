/**
 * File: progressChannel.ts
 * Path: src/main/features/engine/services/progressChannel.ts
 * Description: Server-Sent Events progress channel keyed by job id.
 */
import { type Response } from "express";

// Progress channel — Server-Sent Events keyed by jobId.
import type { ClipRowState } from "../../../../common/types/clipRowState";
import type { AutoEditStep } from "../../../../common/types/autoEditStep";

interface ProgressEvent {
  phase: "downloading" | "processing" | "done" | "error";
  percent: number;
  message?: string;
  /** Named stage: Found the stream, Downloaded segment n of m, Joining n segments, Writing to your folder. */
  stage?: string;
  segment?: number;
  segments?: number;
  /** What the clip's Export row says when it failed (or is being retried). */
  row?: ClipRowState;
  /** Auto-edit phase 1 item 5: which named pipeline step is running. Absent when auto-edit is off. */
  step?: AutoEditStep;
}

interface JobChannel {
  clients: Set<Response>;
  last: ProgressEvent;
  cleanupTimer?: NodeJS.Timeout;
}

const jobs = new Map<string, JobChannel>();

export function getOrCreateJob(id: string): JobChannel {
  let job = jobs.get(id);
  if (!job) {
    job = { clients: new Set(), last: { phase: "downloading", percent: 0 } };
    jobs.set(id, job);
  }
  return job;
}

export function publishProgress(id: string, evt: ProgressEvent) {
  const job = getOrCreateJob(id);
  job.last = evt;
  const payload = `data: ${JSON.stringify(evt)}\n\n`;
  for (const client of job.clients) {
    try {
      client.write(payload);
    } catch {
      /* ignore */
    }
  }
  if (evt.phase === "done" || evt.phase === "error") {
    if (job.cleanupTimer) clearTimeout(job.cleanupTimer);
    job.cleanupTimer = setTimeout(() => {
      for (const c of job.clients) {
        try {
          c.end();
        } catch {
          /* ignore */
        }
      }
      jobs.delete(id);
    }, 5000);
  }
}
