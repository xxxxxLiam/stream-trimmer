/**
 * File: index.ts
 * Path: src/main/features/engine/index.ts
 * Description: Local Express backend entry — /api/info, /api/download,
 * /api/transcript. Uses bundled yt-dlp (with PATH fallback) and ffmpeg-static.
 * Runs via `tsx`. The pieces live in ./app, ./routes, ./services and ./utils;
 * this file wires them together and starts listening.
 */
import { PORT } from "./utils/engineConfig";
import "./services/jobLogs";
import "./services/binaries";
import { app } from "./app";
import { registerRoutes } from "./routes/registerRoutes";
import { sweepStaleCache } from "./services/resumeCache";
import { reapOrphanedChildren } from "./services/childRegistry";

export { isYouTubeUrl } from "./utils/youtubeUrl";
export { appCookieFile, resolveCookieOptions } from "./services/cookies";
export { requestAllowed } from "./app";
export { localTrimArgs } from "./utils/trimArgs";
export { errorResponseFor } from "./utils/errorResponse";

registerRoutes(app);

const STALE_SWEEP_INTERVAL_MS = 60 * 60 * 1000;

function sweepAndLog() {
  const swept = sweepStaleCache();
  if (swept) console.log(`[server] swept ${swept} stale work folder(s)`);
}

// Loopback only: with no host Node binds every interface, which put the whole
// API on the user's LAN.
app.listen(PORT, "127.0.0.1", () => {
  console.log(`[server] listening on http://127.0.0.1:${PORT}`);
  // A hard kill of the app last time may have left a downloader running: stop it before the first run.
  void reapOrphanedChildren().then((n) => n && console.log(`[server] stopped ${n} leftover process(es) from the last run`));
  sweepAndLog();
  // storage-efficiency-plan.md item 2: a folder now goes stale after a day rather than a week,
  // so re-sweeping only at the next launch would leave one sitting around far longer than that on
  // a session that stays open. unref() so this alone never keeps the process alive.
  setInterval(sweepAndLog, STALE_SWEEP_INTERVAL_MS).unref();
});
