# Engine: Updates and sign-in

- State: done. Created 2026-11-24, last active 2026-11-29.
- Decision (Liam, card, 2026-11-29): lift the 360p cap for signed-out downloads and always ask for 1080p. Sign-in wording is now "gated videos" only (PR #319, merged to `rebuild/canvas`). The "at 360p" footer and "Sign in for 1080p" button are gone.
- Risk, not verified against real YouTube: signed-out 1080p needs the PO-token provider running on that platform. It was only checked on Linux. If it is not running the clip comes out low quality and the app says nothing.
- Related: `docs/plans/youtube-signin-feasibility.md`, memory `pot-token-provider-v20.md`.
