/**
 * File: modelDownload.ts
 * Path: src/main/features/engine/services/wordTiming/modelDownload.ts
 * Description: The one-time download of the bigger Whisper model used for the whole-video transcript
 *   (plans/script-cut-plan.md §6 card 2, decided by Liam 5 Dec): large-v3-turbo, q5_0, about 550 MB, MIT.
 *   Streams to a ".part" file while hashing, checks the size and SHA-256, and only then renames it into
 *   place, so a half file or a wrong file is never used. A failure says what happened in plain words and
 *   the caller falls back to the bundled base model. The source URL is injectable so tests run against a
 *   local server; the real download and its speed are Mac checks (cloud cannot reach the host).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export interface ModelSpec {
  file: string;
  url: string;
  bytes: number;
  sha256: string;
}

/** ggerganov/whisper.cpp, ggml-large-v3-turbo-q5_0.bin (size and LFS sha256 from the repository's file listing). */
export const WHISPER_LARGE_TURBO: ModelSpec = {
  file: "ggml-large-v3-turbo-q5_0.bin",
  url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin",
  bytes: 574041195,
  sha256: "394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2",
};

export interface ModelProgress {
  received: number;
  total: number;
}

export class ModelDownloadError extends Error {}

/** The model's path when it is already in `dir` at the right size, else null. */
export function installedModel(spec: ModelSpec, dir: string): string | null {
  const file = path.join(dir, spec.file);
  try {
    return fs.statSync(file).size === spec.bytes ? file : null;
  } catch {
    return null;
  }
}

/**
 * Makes sure `spec` is in `dir`, downloading it once if not. Resolves with its path. Rejects with a
 * ModelDownloadError whose message is fit to show; nothing half-written is left behind.
 */
export async function ensureModel(
  spec: ModelSpec,
  dir: string,
  opts: { onProgress?: (p: ModelProgress) => void; signal?: AbortSignal; fetchImpl?: typeof fetch } = {},
): Promise<string> {
  const have = installedModel(spec, dir);
  if (have) return have;
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, spec.file);
  const part = `${dest}.part`;
  fs.rmSync(part, { force: true });
  const doFetch = opts.fetchImpl ?? fetch;
  let out: fs.WriteStream | undefined;
  try {
    let res: Response;
    try {
      res = await doFetch(spec.url, { signal: opts.signal, redirect: "follow" });
    } catch (e) {
      if (opts.signal?.aborted) throw new ModelDownloadError("The download was cancelled.");
      throw new ModelDownloadError("Clipr could not reach the place the bigger transcript model comes from. Check the internet connection.");
    }
    if (!res.ok || !res.body) throw new ModelDownloadError(`The bigger transcript model could not be downloaded (the server answered ${res.status}).`);
    const hash = crypto.createHash("sha256");
    out = fs.createWriteStream(part);
    let received = 0;
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      hash.update(value);
      received += value.length;
      if (!out.write(value)) await new Promise<void>((r) => out!.once("drain", () => r()));
      opts.onProgress?.({ received, total: spec.bytes });
    }
    await new Promise<void>((resolve, reject) => {
      out!.end((err?: Error | null) => (err ? reject(err) : resolve()));
    });
    if (received !== spec.bytes) throw new ModelDownloadError("The bigger transcript model arrived incomplete, so it was not used.");
    if (hash.digest("hex") !== spec.sha256) throw new ModelDownloadError("The bigger transcript model did not pass its safety check, so it was not used.");
    fs.renameSync(part, dest);
    return dest;
  } catch (e) {
    out?.destroy();
    fs.rmSync(part, { force: true });
    if (e instanceof ModelDownloadError) throw e;
    if (opts.signal?.aborted) throw new ModelDownloadError("The download was cancelled.");
    throw new ModelDownloadError("The bigger transcript model could not be saved. Check there is room on the disk.");
  }
}
