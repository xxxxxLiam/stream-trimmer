# Brief: Engine, Updates and sign-in — audit run 2, area A polish

Owner: "Engine: Updates and sign-in". Finding: `run-2/areas/A.md` A2-6.

- **A2-6 (polish)** a "Clipr data" folder is created in Downloads for every user at launch (`src/main/features/system/services/systemService.ts:40-44`). Create it only when something is first written there, or keep app data under userData.

The major A2-1 (a rejected saved session: `sessionPhase.ts:57` `signIn.sessionEnded()` doesn't reach the signal read by `signInService.ts:13`) is being re-checked on the current tip and will follow as an addendum if confirmed. If you have time, look at it now.

Definition of done: a test with a negative control in the PR; full `npm run check` green; reply to "Planning: Full functional audit" with the PR link.
