# Plan: first-use tutorials (tips)

Status: decided 2026-11-24. Liam chose on cards: pointers on the controls with at most 3 steps, and a "Turn off tips" link on every tip plus an on/off switch and "Show all tips again" in Help. Renderer builds it after the restructure; Design draws it once the cards are answered.

## What Liam asked
The first time someone opens any panel or feature (Markers, for example), a very short, very brief walkthrough explains what each control does. Help (the ? in the top bar) can replay them. He also pointed out that "Join" and "Review next" mean nothing without context.

## Rule zero: labels first, tips second
A tip explains what something is for; it never rescues a confusing label. Before any tip is written, every control it covers must pass the CLAUDE.md test: if it needs jargon to explain, it isn't finished. So "Join" and "Review next" get plain names first (Design's job, e.g. "Join into one clip"). Tips then cover the "why", in one sentence.

## Shape (recommended, see cards)
- **Format:** coach marks. A small card next to the control, with a soft highlight on it. One sentence each, no images or video.
- **Length:** at most 3 steps per panel or feature, shown as "1 of 3". Steps beyond 3 mean the feature is too complex, or the tip is covering too many controls.
- **Learning by doing (TG-0299):** where possible, a step waits for the real action ("Press I to mark the start") instead of Next.
- **Trigger:** the first time a panel opens or a feature is first used, and only once it has its content loaded (not over an empty or loading state). Never on top of another tip, never during a download's first seconds, never on first launch before a link has loaded (the first screen must read as a plain downloader, per the ICP and TG-0296/0297).
- **Tracking:** a list of tip ids seen, with a version, kept in the local settings file. Raising a tip's version shows it again once after a redesign. Kept per machine; there are no accounts.
- **Dismiss:** "Got it" ends it, Esc closes, Enter or the arrow keys move between steps, and clicking anywhere else closes it. Each tip's card has a small "Turn off tips" link.
- **Keyboard and scroll:** focus moves to the card and returns to the control afterwards. A highlighted control inside a scrolling panel is scrolled into view by code (no visible scrollbars, per CLAUDE.md).
- **Help:** the ? lists every tip by panel ("Markers", "Bank", "Clip menu"...), each with Replay, plus "Show all tips again" and the "Turn tips on/off" switch. Replay opens the panel first if it's closed.

## Fit with the ICP and Tim Gabe
- ICP: users are editors who expect "just another YouTube downloader" and grow into the power features. Tips appear only when someone reaches a feature, so they meet complexity when they choose it, not up front (TG-0296, TG-0303's "right amount of friction").
- Short enough to feel finishable (TG-0298); progress shown as "1 of 3" (TG-0301).
- Where a visual cue can teach on its own, prefer it over a tip (TG-0302). Liam's grouped border for joinable sections is an example.

## Build cost (Renderer)
- One tip component (card, highlight, step counter, keyboard handling): medium, about 2 to 3 days with tests.
- A registry: tip id, version, panel, target control and text. Small.
- Seen-list in settings, plus the Help list and Replay: small.
- Writing each panel's tips: small each, but only after that panel's labels are final.
- Tests: a tip shows once and never again after Got it; turning tips off stops all of them; a version bump reshows once; Esc closes and returns focus; Replay from Help works with the panel closed.
