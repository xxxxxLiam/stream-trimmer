/**
 * File: rendererCache.ts
 * Path: src/main/modules/maintenance/rendererCache.ts
 * Description: Clears the default session's HTTP and code cache at launch (storage-efficiency-
 *   plan.md item 4). The app's own UI is served from http://127.0.0.1:<port>, a different port
 *   every launch, so Chromium's cache keys by an origin it never revisits — every launch leaves
 *   behind another ~0.9MB copy nothing ever reuses, growing to Chromium's cap over months.
 *   Cookies and storage (the imported cookies.txt is a separate file, not session storage) are
 *   untouched; only the HTTP and V8 code cache.
 */
import electron from "electron";

const { session } = electron;

export async function clearStaleRendererCache(): Promise<void> {
  try {
    await session.defaultSession.clearCache();
  } catch {
    /* best effort: a failed clear just leaves the next launch's cache a little larger */
  }
  try {
    await session.defaultSession.clearCodeCaches({});
  } catch {
    /* best effort */
  }
}
