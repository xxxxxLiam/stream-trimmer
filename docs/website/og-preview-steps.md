# Link preview (docs/og.png)

1. Copy `og.png` (the version without the nav bar; the earlier one is og-with-header.png) over `docs/og.png` in your clipr clone (1200x630, cropped from your screenshot).
2. In `index.html`, the tags already point at it:
   `og:image` = https://xxxxxliam.github.io/clipr/docs/og.png (twitter uses og:image as its fallback).
   Only the alt text should change. Replace the line
   `<meta property="og:image:alt" content="The Clipr workspace with a clip marked on the timeline." />`
   with
   `<meta property="og:image:alt" content="Clipr: Only the seconds you need. Stop downloading two-hour videos for forty seconds, with the app window below." />`
3. Commit and push. Messaging apps cache previews, so after it is live use Facebook's Sharing Debugger or LinkedIn Post Inspector to refresh, and expect Slack/WhatsApp to take a while.
