/**
 * File: exportHarness.ts
 * Path: src/main/features/engine/testSupport/exportHarness.ts
 * Description: Boots the real Express server in a child process with a fake
 * yt-dlp binary, so the channel exporter can be exercised end to end. Nothing
 * is stubbed inside the server itself — the request goes over HTTP, yt-dlp is
 * spawned for real, and the CSVs land on a real disk.
 */
import { spawn, type ChildProcess } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { StringDecoder } from "node:string_decoder";

/** Where the engine lives, as path segments under the repository root. */
const ENGINE_DIR = ["src", "main", "features", "engine"];
const ENGINE_ENTRY = [...ENGINE_DIR, "index.ts"];

// Resolved from the working directory rather than from this file's own
// location, so the harness works whether it is run directly by tsx or from a
// bundle written somewhere else.
function findRepoRoot(): string {
  let dir = process.cwd();
  for (;;) {
    if (fs.existsSync(path.join(dir, "package.json"))) {
      const pkg = path.join(dir, ...ENGINE_ENTRY);
      if (fs.existsSync(pkg)) return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      throw new Error(
        `could not locate the repository root from ${process.cwd()}`,
      );
    }
    dir = parent;
  }
}

const repoRoot = findRepoRoot();
const here = path.join(repoRoot, ...ENGINE_DIR, "testSupport");

export interface FakeChannel {
  /** Extra environment for the server process (and so the fake yt-dlp). */
  env?: Record<string, string>;
  longform?: number;
  shorts?: number;
  commentsPerVideo?: number;
  transcriptLines?: number;
  channelName?: string;
  /** Video ids whose comment fetch should fail, as yt-dlp would report it. */
  noComments?: string[];
  /**
   * Caps the server's heap. Used to prove that a large export streams rather
   * than accumulates: a run that holds every row would exhaust this.
   */
  maxOldSpaceMb?: number;
  /**
   * Heights the single-video probe lists in `formats` — what /api/download
   * compares the finished clip against. Left out, the probe reports none and
   * the quality safety net has nothing to judge, which is how the exporter
   * tests see it.
   */
  availableHeights?: number[];
  /** Audio tracks the probe lists, as yt-dlp tags them ("Spanish (dubbed-auto)"). */
  audioTracks?: { language: string; format_note: string }[];
  /**
   * The height a clip download actually comes back at, per player-client
   * list: `primary` for the server's first attempt, `fallback` for the retry
   * it makes when the first one is degraded. This is the knob that reproduces
   * "1080p was listed, 360p arrived".
   */
  deliveredHeights?: { primary: number; fallback: number };
}

export interface Harness {
  baseUrl: string;
  tmpDir: string;
  stop(): Promise<void>;
  /** Everything the server logged, for diagnosing a failed assertion. */
  log(): string;
  /**
   * How many yt-dlp calls of each kind the exporter has made so far
   * ("listing", "metadata", "comments", "subtitles"). This is what shows that
   * an unselected part costs nothing rather than merely being dropped.
   */
  calls(): Record<string, number>;
  /** Forget the counts, so the next export can be measured on its own. */
  resetCalls(): void;
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

const require_ = createRequire(import.meta.url);

/** Bundles server/index.ts the way the packaged app does. */
function buildServer(outFile: string): void {
  const esbuild = require_("esbuild") as typeof import("esbuild");
  esbuild.buildSync({
    entryPoints: [path.join(repoRoot, ...ENGINE_ENTRY)],
    outfile: outFile,
    bundle: true,
    platform: "node",
    target: "node18",
    format: "cjs",
    loader: { ".ts": "ts" },
    external: ["electron", "ffmpeg-static", "youtube-dl-exec", "onnxruntime-node"],
    logLevel: "silent",
  });
}

export async function startHarness(channel: FakeChannel = {}): Promise<Harness> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ytclip-test-"));
  // The server's checkpoint folders and CSV output land in the OS temp dir, so
  // each harness gets its own to keep runs from colliding.
  const serverTmp = path.join(tmpDir, "tmp");
  const resources = path.join(tmpDir, "resources");
  const binDir = path.join(resources, "bin");
  fs.mkdirSync(serverTmp, { recursive: true });
  fs.mkdirSync(binDir, { recursive: true });

  // resolveYtDlp() looks for <ELECTRON_RESOURCES>/bin/yt-dlp first, which is
  // how the packaged app finds its bundled binary.
  const fake = path.join(here, "fakeYtDlp.cjs");
  const ytDlp = path.join(binDir, "yt-dlp");
  fs.writeFileSync(
    ytDlp,
    `#!/bin/sh\nexec "${process.execPath}" "${fake}" "$@"\n`,
  );
  fs.chmodSync(ytDlp, 0o755);
  // The exporter never runs ffmpeg, but /api/download probes every finished
  // clip with it to find out what resolution actually arrived.
  const fakeFfmpeg = path.join(here, "fakeFfmpeg.cjs");
  const ffmpeg = path.join(binDir, "ffmpeg");
  fs.writeFileSync(
    ffmpeg,
    `#!/bin/sh\nexec "${process.execPath}" "${fakeFfmpeg}" "$@"\n`,
  );
  fs.chmodSync(ffmpeg, 0o755);

  // yt-dlp's own [jsc:deno] step needs this to be findable too — without it,
  // jsRuntimeProblem() reports deno missing, which turns every "format not
  // available" test into the "reinstall Clipr" failure instead of the one
  // actually being tested. A version line is all the probe reads.
  const deno = path.join(binDir, "deno");
  fs.writeFileSync(deno, `#!/bin/sh\necho "deno 1.0.0 (fake, test harness)"\n`);
  fs.chmodSync(deno, 0o755);

  // The bundle keeps ffmpeg-static external, exactly as the packaged build
  // does, so it has to sit where node can resolve the repo's node_modules.
  const bundleDir = path.join(repoRoot, "node_modules", ".cache", "ytclip-test");
  fs.mkdirSync(bundleDir, { recursive: true });
  const bundle = path.join(bundleDir, `${path.basename(tmpDir)}.cjs`);
  buildServer(bundle);

  const callLog = path.join(tmpDir, "yt-dlp-calls.log");

  const port = await freePort();
  const nodeArgs = channel.maxOldSpaceMb
    ? [`--max-old-space-size=${channel.maxOldSpaceMb}`, bundle]
    : [bundle];
  const child: ChildProcess = spawn(process.execPath, nodeArgs, {
    cwd: repoRoot,
    env: {
      ...process.env,
      PORT: String(port),
      ELECTRON_RESOURCES: resources,
      VITE_ENABLE_CHANNEL_DATA: "1",
      TMPDIR: serverTmp,
      TMP: serverTmp,
      TEMP: serverTmp,
      FAKE_LONGFORM: String(channel.longform ?? 12),
      FAKE_SHORTS: String(channel.shorts ?? 8),
      FAKE_COMMENTS: String(channel.commentsPerVideo ?? 3),
      FAKE_TRANSCRIPT_LINES: String(channel.transcriptLines ?? 2),
      FAKE_CHANNEL_NAME: channel.channelName ?? "Test Channel",
      FAKE_NO_COMMENTS: (channel.noComments ?? []).join(","),
      FAKE_AUDIO_TRACKS: JSON.stringify(channel.audioTracks ?? []),
      FAKE_AVAILABLE_HEIGHTS: (channel.availableHeights ?? []).join(","),
      FAKE_HEIGHT_PRIMARY: String(channel.deliveredHeights?.primary ?? 0),
      FAKE_HEIGHT_FALLBACK: String(channel.deliveredHeights?.fallback ?? 0),
      FAKE_CALL_LOG: callLog,
      // The exporter's owner gate. "*" is the private-build setting that
      // admits any machine; a test that wants the gate closed overrides it.
      VITE_OWNER_MACHINES: "*",
      ...(channel.env ?? {}),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let output = "";
  child.stdout?.on("data", (c) => (output += c.toString()));
  child.stderr?.on("data", (c) => (output += c.toString()));

  const baseUrl = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 30_000;
  for (;;) {
    if (child.exitCode !== null) {
      throw new Error(`server exited early (${child.exitCode}):\n${output}`);
    }
    try {
      // No health endpoint; this one is a plain GET that always answers.
      const res = await fetch(`${baseUrl}/api/cache/usage`);
      if (res.ok) break;
    } catch {
      /* not up yet */
    }
    if (Date.now() > deadline) {
      throw new Error(`server did not start in time:\n${output}`);
    }
    await new Promise((r) => setTimeout(r, 100));
  }

  return {
    baseUrl,
    tmpDir,
    log: () => output,
    calls: () => {
      const counts: Record<string, number> = {};
      let raw = "";
      try {
        raw = fs.readFileSync(callLog, "utf8");
      } catch {
        return counts; // nothing spawned yet
      }
      for (const line of raw.split("\n")) {
        const kind = line.trim();
        if (kind) counts[kind] = (counts[kind] ?? 0) + 1;
      }
      return counts;
    },
    resetCalls: () => fs.rmSync(callLog, { force: true }),
    stop: async () => {
      // The server may already be gone — a test can deliberately push it out
      // of memory — and "exit" never fires twice, so waiting unconditionally
      // would hang the run.
      if (child.exitCode === null && child.signalCode === null) {
        child.kill("SIGKILL");
        await new Promise((r) => child.once("exit", r));
      }
      fs.rmSync(tmpDir, { recursive: true, force: true });
      fs.rmSync(bundle, { force: true });
    },
  };
}

export interface ExportRequest {
  url?: string;
  contentType?: "all" | "shorts" | "longform";
  limit?: number | "all";
  includeVideoDetails?: boolean;
  includeComments?: boolean;
  includeTranscripts?: boolean;
  fresh?: boolean;
  deliver?: "rows" | "path";
}

export async function runExport(
  harness: Harness,
  body: ExportRequest = {},
): Promise<any> {
  const jobId = `test_${crypto.randomUUID()}`;
  const res = await fetch(
    `${harness.baseUrl}/api/channel/export?jobId=${jobId}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: "https://www.youtube.com/@testchannel",
        contentType: "all",
        includeComments: false,
        includeTranscripts: false,
        ...body,
      }),
    },
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      `export failed (${res.status}): ${data?.error ?? JSON.stringify(data)}`,
    );
  }
  return data;
}

/** Splits a CSV produced by the exporter into rows of cells. */
export function parseCsv(text: string): string[][] {
  const body = text.startsWith("﻿") ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (inQuotes) {
      if (ch === '"') {
        if (body[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" && body[i + 1] === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i++;
    } else {
      cell += ch;
    }
  }
  if (cell || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** Reads one of the exporter's CSVs as objects keyed by its header row. */
export function readCsvFile(file: string): Record<string, string>[] {
  const rows = parseCsv(fs.readFileSync(file, "utf8"));
  if (rows.length === 0) return [];
  const [header, ...rest] = rows;
  return rest.map((cells) => {
    const out: Record<string, string> = {};
    header.forEach((name, i) => (out[name] = cells[i] ?? ""));
    return out;
  });
}

/**
 * Counts the data rows of a CSV and returns the last one, holding only a
 * single row in memory.
 *
 * The streaming test deliberately produces a transcripts.csv larger than the
 * heap the exporter is allowed, to prove the exporter streams. Asserting that
 * with readCsvFile then undoes the point: it pulls the whole file into one
 * string and builds an object per row, so the *test* process needs gigabytes
 * and aborts with SIGABRT on a smaller machine. That is what turned CI red
 * while the exporter itself was behaving.
 *
 * Rows are counted by scanning for newlines outside quotes rather than by
 * splitting lines, because a quoted field may legally contain one.
 */
export function scanCsvFile(file: string): {
  rows: number;
  last: Record<string, string>;
} {
  const fd = fs.openSync(file, "r");
  const buf = Buffer.allocUnsafe(1 << 20);
  const decoder = new StringDecoder("utf8");

  let inQuotes = false;
  let pendingQuote = false; // saw a quote inside quotes; "" is an escaped one
  let sawCR = false; // outside quotes: only \r\n ends a row, as parseCsv does
  let current = "";
  let lastComplete = "";
  let headerLine: string | null = null;
  let rows = 0;

  const endRow = () => {
    const line = current;
    current = "";
    if (headerLine === null) {
      headerLine = line;
      return;
    }
    if (line === "") return; // trailing newline at EOF
    rows += 1;
    lastComplete = line;
  };

  try {
    for (;;) {
      const read = fs.readSync(fd, buf, 0, buf.length, null);
      if (read === 0) break;
      const chunk = decoder.write(buf.subarray(0, read));
      for (const ch of chunk) {
        if (pendingQuote) {
          pendingQuote = false;
          if (ch === '"') {
            current += '""';
            continue;
          }
          inQuotes = false;
          current += '"';
          // fall through and handle ch normally
        }
        if (inQuotes) {
          if (ch === '"') pendingQuote = true;
          else current += ch;
          continue;
        }
        if (sawCR) {
          sawCR = false;
          if (ch === "\n") {
            endRow();
            continue;
          }
          current += "\r";
          // fall through: this character is ordinary
        }
        if (ch === "\r") {
          sawCR = true;
          continue;
        }
        if (ch === '"') {
          inQuotes = true;
          current += ch;
          continue;
        }
        current += ch;
      }
    }
  } finally {
    fs.closeSync(fd);
  }
  current += decoder.end();
  if (pendingQuote) current += '"';
  if (sawCR) current += "\r";
  if (current !== "") endRow();

  const header = headerLine === null ? [] : (parseCsv(headerLine)[0] ?? []);
  const cells = lastComplete === "" ? [] : (parseCsv(lastComplete)[0] ?? []);
  const last: Record<string, string> = {};
  header.forEach((name, i) => (last[name] = cells[i] ?? ""));
  return { rows, last };
}
