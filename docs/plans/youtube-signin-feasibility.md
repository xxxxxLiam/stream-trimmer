# Can YouTube sign-in be easier than cookies.txt? (feasibility, 26 Nov)
Liam asked for this to be confirmed before anything is built. Sources: the current code (main, 26 Nov), yt-dlp's documented behaviour, and two 2026 write-ups ([dev.to, "6 ways to get YouTube cookies for yt-dlp in 2026"](https://dev.to/osovsky/6-ways-to-get-youtube-cookies-for-yt-dlp-in-2026-only-1-works-2cnb), [Atlas survey, 7 Jun 2026](https://laoujin.github.io/Atlas/research/2026-06-07-self-hosted-youtube-archiver-for-jellyfin-2026/youtube-auth-cookies-watch-later-mechanics-2026/)). Nothing here is verified against real YouTube, because cloud sessions can't reach it.

## 1. In-app "Sign in to YouTube" window: NO, not buildable reliably
- **Why it broke before:** Clipr had this. The code's own note (`src/main/features/youtube/services/youtubeSession.ts`) records why it was removed. Google refuses Google Account sign-in from embedded browsers as deliberate policy, enforced since January 2021. Electron identifies itself through User-Agent Client Hints whatever user agent it sends, so Google shows "This browser or app may not be secure".
- Workarounds (faking the browser, or opening the system browser and catching the cookies) break Google's policy, break again whenever Google tightens detection, and risk the user's account. yt-dlp's own YouTube OAuth login was removed because YouTube stopped allowing it ("Login with OAuth is no longer supported").
- **Verdict:** don't build it. It would be the buggiest option, not the fix.

## 2. Read the sign-in from the user's browser (yt-dlp `--cookies-from-browser`): YES for some browsers
| Browser | Windows | Mac | Notes |
|---|---|---|---|
| **Firefox** | works | works | Cookies aren't encrypted. yt-dlp copies the database, so Firefox can stay open. Both 2026 write-ups say this is the one route that still works |
| **Chrome, Edge, Brave** | **doesn't work** | works, with a one-time macOS prompt | On Windows, Chrome 127+ (July 2024) uses app-bound encryption that outside apps can't decrypt, even as Administrator. Edge and Brave are built on the same base and are expected to behave the same. On Mac, the Keychain asks once to let Clipr read "Chrome Safe Storage" |
| **Safari** | — | only with Full Disk Access | The user has to allow it in System Settings, which is too much to ask, so skip it |

- **Likely reasons it broke before:** Chrome on Windows (app-bound encryption), and Chrome locking its cookie file while open on Windows. Also, Clipr writes the cookie jar back after each run, which mixes badly with a browser that keeps rotating the same session.
- **How to make it robust now:** read the browser **fresh, read-only, on every run** (never write back to it), so the browser's own rotation never leaves Clipr with a stale copy. Try in order: Firefox, then (on Mac) Chrome, Edge and Brave, then the cookies.txt you already have. Only when none gives a signed-in session does the footer show "Sign in for 1080p", as already approved. That keeps the approved design as it is ("Clipr silently uses the browser's YouTube sign-in"). It just makes it actually work on Firefox and on Mac Chromium.
- **No conflicting updates found** with the current app (19.x): the engine already accepts `cookiesFromBrowser` (`services/cookies.ts`), and the PO-token and client handling in `ytdlpOptions.ts` is the same for both cookie sources.

## Risks to say plainly
- Windows users on Chrome or Edge (likely most Windows users) still need the cookies.txt route. Browser reading helps Firefox users everywhere, and all Mac users.
- YouTube can flag accounts used for heavy automated downloading. At under 15 clips a day the risk is low, but it isn't zero. The Help page could say so in one line.
- On terms of service: YouTube's terms don't allow downloading without permission whichever way the sign-in is read. This changes nothing about Clipr's existing position. The user's own session stays on their machine, as today.

## Recommendation
Build #2 as above: Firefox everywhere, Chromium browsers on Mac, and cookies.txt kept as the fallback (and the only route for Chrome and Edge on Windows). Don't build #1. Engine is small to medium (a browser detection order, a read-only run per yt-dlp call, and tests with fixture cookie databases). Renderer only gets a Help line naming which browser was used.

---
# Unified recommendation (26 Nov, after Liam's second opinion)
This merges the second opinion Liam got (his PDF, "YouTube sign-in options for an Electron clip downloader") with the findings above. It replaces the recommendation above. Nothing is built until Liam approves.

## Where both agree
- **In-app Electron login: no.** Google blocks embedded sign-in on purpose, and that's why it was removed before.
- **`--cookies-from-browser`** works for Firefox (Mac and Windows) and Chromium browsers on Mac (one Keychain prompt). It's effectively dead for Chrome, Edge and Brave on Windows. Safari needs Full Disk Access, so skip it.
- **Stale cookies come from rotation.** A yt-dlp maintainer confirms it in [yt-dlp#13445](https://github.com/yt-dlp/yt-dlp/issues/13445): "YouTube very aggressively rotates your cookies. If you browse the site *at all* in the same logged-in session that you exported the cookies from, your cookiefile could be DOA."
- OAuth is gone from yt-dlp, and PO tokens and client changes cause many failures that look like cookie failures.

## Must-check items, with findings
| Item | Finding |
|---|---|
| A yt-dlp maintainer proposing to remove Chromium-on-Windows support (Dec 2025) | **Not confirmed.** I couldn't find the statement. It doesn't change the plan, because Chromium on Windows doesn't work either way. |
| **Device-bound session credentials (DBSC)** | **Real, and it matters on Windows.** It was reported generally available in Chrome **on Windows**, rolling out from 25 May 2026, and on by default for personal Google accounts ([Cybersecurity News, 30 May 2026](https://cybersecuritynews.com/chromes-device-bound-session-credentials/); Google's own 2025 post called it Windows open beta: [Workspace blog](https://workspace.google.com/blog/identity-and-security/defending-against-account-takeovers-top-threats-passkeys-and-dbsc)). It ties Chrome's Google session to that device's key, so copied Chrome cookies stop working elsewhere. Default-on for consumer accounts isn't confirmed by Google itself. Nothing says it applies to **Firefox** or to Chrome on **Mac**. |
| The second opinion's Tier 1 (an app-owned profile in the user's **Chrome or Edge**, read over DevTools) | Reported working on Mac only, with Windows unverified. On Windows, app-bound encryption plus DBSC make it the most likely place to fail, and DevTools-port sign-ins are being refused (July 2026 report). **Don't build it on Windows Chrome or Edge.** |
| PO tokens, and the signed-in client breaking in Aug 2026 | Already handled by keeping yt-dlp updated (silent tool updates are approved) and the client list in `ytdlpOptions.ts`. Add logging of the client and error for each failure. |

## The better version of Tier 1: a sign-in profile in Firefox, owned by Clipr
It keeps the second opinion's idea (a profile only Clipr uses, so nothing browses in it and rotation stops) but runs it on **Firefox**, which avoids every Windows blocker:
- Clipr opens the user's **installed Firefox** with its own profile (`firefox -no-remote -profile <userData>/signin-profile https://accounts.google.com/...youtube`). This is a real browser, which Google allows, with no debug port. The user signs in once and closes the window.
- Clipr reads that profile's `cookies.sqlite` directly, read-only, on every run. Firefox cookies aren't encrypted and DBSC doesn't apply to Firefox. It works the same on Mac and Windows, and nobody browses in that profile, so YouTube doesn't rotate the session out from under it.
- It needs Firefox installed. If it isn't, "Sign in for 1080p" offers to download Firefox, or the existing routes.

## Recommended build, in order
1. **A real sign-in check, plus failure logging** (small; worth doing whatever else is picked). Replace "connected" with a probe: resolve formats on a known age-restricted video, and compare the heights offered with and without the session. Log the yt-dlp client and error for every failure, so cookie problems and extraction problems can be told apart.
2. **Read the user's own browser, read-only, on every run** (small to medium): Firefox on Mac and Windows, then Chrome, Edge and Brave on Mac. Never write back. This silently covers people who are already signed in.
3. **"Sign in with Firefox"**, the Clipr-owned profile above (medium). It becomes the main action behind the approved "Sign in for 1080p" pill, ahead of the cookies.txt steps in Help.
4. **cookies.txt stays** as the last route, and the only one for Windows users who won't install Firefox.
5. **Not built:** the in-app login window, and Chrome or Edge owned profiles on Windows. A Chrome-owned profile on Mac could come later if Firefox-less Mac users need it.

Tier 0 (no cookies for public videos) stays as it is now. Clipr only needs the session for 1080p and age or bot checks, and the probe in step 1 decides when it's used.

**Effort:** Engine about 2 to 3 days in total (step 1 half a day, step 2 one day, step 3 one to one and a half days with tests against fixture profiles). Renderer is small (the pill's new first action and Help wording). Design draws the "Sign in with Firefox" step inside the approved Help sign-in page. None of it can be verified against real YouTube from the cloud, so steps 2 and 3 need a check on Liam's Mac and a Windows machine.

## Terms of service and legal (for Liam, not decided here)
YouTube's terms are widely read as prohibiting downloads through third-party tools, and yt-dlp warns that accounts can be banned. Clipr only ever uses the user's own session on their own machine, and nothing is sent anywhere, but **a legal review is worth doing before sign-in is promoted**. Help should also say in one line that heavy use can get an account flagged.

## Update (26 Nov, 12:41 UTC): sign-in matters for fewer videos
The Engine thread found that the "every video seems gated" problem is mostly a PO-token and client-setup issue, not a sign-in one. Once Engine bundles a PO token provider and fixes the yt-dlp client ladder, 1080p and normal availability should work **without signing in**. Sign-in is then needed only for age-restricted, members-only or private videos. (Bundling the provider, which is GPL-3.0, needs its own legal check with Liam first, separately from this plan.)
- The approved footer pill ("at 360p" plus "Sign in for 1080p") should show only when a video is actually account-gated, with its wording changed to say so (for example "Sign in to download this video"). That goes to Design and Renderer once Engine's fix lands.
- **Revised recommendation:** build steps 1 and 2 (the real check plus read-only browser reading; about 1.5 days). Keep step 3 ("Sign in with Firefox") ready to build if account-gated videos turn out to be common for clippers. Podcasts and lifestyle videos rarely are.

## Go (Liam, 26 Nov 12:42 UTC: "implement the relevant changes"): the lighter plan
Order:
1. **Engine, now:** the PO-token fix (bundled bgutil provider, mweb and web_creator in the client ladder), plus the one-command monthly updater. This is the main fix for quality and availability.
2. **Engine, right after it, same thread:** step 1 (a real sign-in check on a known age-restricted video, plus logging of the client and error for each failure) and step 2 (read-only browser reading on every run: Firefox on Mac and Windows, then Chrome, Edge and Brave on Mac; cookies.txt stays as the fallback). The session is used only when a video is account-gated.
3. **Design, then Renderer, after 1 lands:** the footer pill shows only on account-gated videos, with new wording (for example "Sign in to download this video") in place of "at 360p" and "Sign in for 1080p".
4. **Ready, not built:** "Sign in with Firefox" (the Clipr-owned profile). Build it if gated videos turn out to be common.

**Release gates (nothing ships before both):** Liam's OK on the GPL-3.0 licence for bundling bgutil, and a live `yt-dlp -v -F` capture from Liam's machine showing the ladder delivers 1080p without signing in.

**Gates cleared (26 Nov, 13:54 UTC):** Liam settled the GPL question (bgutil runs as a separate subprocess, and its source is published in clipr) and approved shipping v20.0.0 as a pre-release he tests himself. The sign-in check and browser reading follow after v20, through Engine.
