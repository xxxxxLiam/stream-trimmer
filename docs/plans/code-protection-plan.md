# Plan: protect the shipped app's code (Liam, 26 Nov)
Status: DECIDED (Liam, card, 26 Nov): **option B, lock it and scramble the engine**. Ready to build. Owner once decided: Release (build and packaging), with Engine for the main and engine bundles. It applies to every public build.

## The honest frame
The source already stays private: stream-trimmer is a private repo, and only installers go to the public clipr repo. What ships is JavaScript inside the installer, and anything that runs on a user's computer can be read in the end. Industry practice for Electron, which Slack, Discord and VS Code-style apps follow, is to make reading and reuse **slow and unrewarding**, not impossible. So the plan raises the cost and removes the easy routes. It doesn't promise secrecy. Real secrets (tokens, keys) must never be in the app at all. That's already true: the GitHub token lives only in the relay Worker, and the owner gate's value is baked only into Liam's own build.

## What ships today (main, checked 26 Nov)
- asar packaging is **on**, and `.map` and `.ts` files are excluded from the package. Good.
- The renderer is built by Vite, which minifies by default, and ships no source maps.
- The main process and the engine are bundled by esbuild (`scripts/build-main.cjs`, `build-server.cjs`) **without minifying**. Anyone who unpacks the asar (one `npx asar extract` command) reads them like source, comments included. This is the biggest gap, because the engine holds the download know-how.
- No Electron fuses are set. So `ELECTRON_RUN_AS_NODE`, `--inspect` and `NODE_OPTIONS` work on the shipped app, and it can be made to load an edited, unpacked app. asar integrity is off.

## The options (card)
| | A. Minify and lock | B. A plus obfuscation (recommended) | C. A plus compiled bytecode |
|---|---|---|---|
| Main and engine | minified, names mangled, comments stripped | obfuscated with javascript-obfuscator (string array, renamed identifiers, dead-code injection light; control-flow flattening off for speed) | compiled to V8 bytecode (bytenode). No JS text ships at all |
| Renderer | minified (as now) | minified | minified |
| Fuses | RunAsNode off, NODE_OPTIONS off, inspect off, OnlyLoadAppFromAsar on, asar integrity on | same | same |
| How hard to read | readable with a formatter in an afternoon | hours to days to follow the engine logic | the strongest practical option; needs a bytecode decompiler |
| Cost | build +seconds; nothing at runtime | build +1 to 2 min; engine about 5 to 15% slower at startup; bundle about 1.5 to 2× bigger | a separate compile per OS **and CPU type** (Mac Intel and Apple Silicon separately), tied to the exact Electron version; a known class of breakages (`Function.toString`, some dynamic code) |
| Risk tonight | low | low to medium (the full test suite must pass on the obfuscated bundle) | medium to high with the current release workflow |

All three options: **don't ship source maps**, but keep them **privately** for each release (a Release artifact on the private repo, or the relay's storage), so a crash report's minified stack can be turned back into file and line by Liam or a thread. Crash reports stay useful, and users can't read the source. Add a small `npm run decode-stack -- <version>` script.

## Limits worth knowing
- **Unsigned builds:** asar integrity checks the asar against a hash in the app's own files. On an unsigned Mac or Windows build, someone determined can edit both. It still stops casual tampering and drive-by "patched Clipr" copies. Signing later makes it strong.
- **Fuses** are the cheap, high-value part, since they close the "run this app as a plain Node shell" route.
- Obfuscation and bytecode protect the **engine's logic**. The UI is visible on screen anyway.
- Debugging: the threads debug from source and tests as now. Only shipped builds are hardened, and a `CLIPR_DEV_BUILD` stays readable for the audit harness.

## Build steps (after the card)
1. Release: set `electronFuses` in the electron-builder config (all five above), plus asar integrity.
2. Engine: minify main and the engine in esbuild (with `keepNames` off, and legal comments kept only in `THIRD-PARTY-NOTICES.md`). For option B, add an obfuscation step after esbuild for production builds only. For option C, add bytenode per OS and CPU type in the release jobs.
3. Release: produce private source maps for each version and keep them out of the installers, plus `decode-stack`.
4. Prove it: unpack a built installer in the cloud (Linux AppImage) and show that no `.map` files ship, that comments and readable names are gone in main and the engine, that `ELECTRON_RUN_AS_NODE=1` does nothing, and that `npm run check` plus the harness smoke run pass on the hardened build.
