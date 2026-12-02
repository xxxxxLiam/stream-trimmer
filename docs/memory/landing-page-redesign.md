---
name: landing-page-redesign
description: Landing page redesign (25 Nov 2026): Cloudflare-style layout in Clean Cut brand; options, status and what carries over
metadata:
  type: project
  modified: 2026-11-25T04:40:37.705Z
---

Liam (2026-11-25) wants the public clipr landing page redesigned in the style of Cloudflare's landing page (he sent a screen recording). Take the rhythm only: framed 1200px column with hairlines and + marks, big hero panel with a bottom "sunrise" glow, centred section heads, 3-up feature strip, before/after split, tabbed section, closing CTA card with a ticker band, slim footer. No Cloudflare brand, copy or imagery.

Thread "Design: Redesign landing page" drew 3 options (A slate panel + sunrise, B Ice block hero, C app rising out of the hero; C recommended; Liam picked C on 25 Nov). Files: /mnt/project-files/design/options/landing-options-full.png, landing-options-hero.png, landing-option-a/b/c.png, source in design/options/landing-src/. Dropped from Cloudflare's structure: testimonials (no real quotes yet), pricing tiers (Clipr is free), team bento, big footer. Status: brief written (briefs/website-landing-redesign.md) and handed to the Website thread; decision logged in plans/decisions-current.md "Landing page".

**Why:** "Website: Audit run 1 fixes" was told not to polish the old layout; its content fixes (OG/favicon, Apple Silicon wording, phone note, report route via Help, README) carry over into the build brief.

Product shots in the mockup are the canvas Main01Layout render; the real build must use rebuild/canvas captures with a real video frame (the R1-final app capture showed a grey overlay over the video and Export panel).

Liam asked (25 Nov) about "some Cloudflare configuration": nothing in plans or repos needs Cloudflare. The likely thing is the crash-report relay, which has no host yet (REPORT_RELAY_URL is "" in src/renderer/src/features/help/utils/reports.ts on rebuild/canvas). A Cloudflare Worker is a candidate host; undecided. Related: [[clipr-user-profile]].

Update 25 Nov 06:55: Liam picked C2 (Frost grain gradient, full-bleed hero, window inside with padding; site-only exception to Foundation 'no gradients'). Final reference design/options/landing-final.png; brief has a Revision 2 section. Footer credit: "Proudly developed by IDK Solutions" (Liam said 'Haiku Solutions' by voice; read as IDK Solutions, unconfirmed). Audit doc: https://claude.ai/artifact/5Ai8iU8GczVorsdYEbcG8f. Open: pain-first subheadline and phone layout questions in that doc.
