# Brief: Renderer: Export and History — audit run 1 fixes (part 3: contrast)

Owner: **Renderer: Export and History** (same rules). Evidence: `areas/F.md` F-14.

- **F-14 (polish)** Dimmed rows (made clips in Export, missing files in History) use opacity 0.6 and fall to 3.1–3.2:1 contrast. CLAUDE.md: disabled text uses the `disabled` token, never an opacity modifier. Use the token (and `fg-dim` for secondary text).

Definition of done: a test (computed colour is the token, not opacity) with a **negative control**; PR into `rebuild/canvas` with `[skip release]`; reply with the link.
