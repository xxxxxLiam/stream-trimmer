# Brief: Engine: Updates and sign-in — audit run 2 fixes (engine, data, reports)

Owner: **Engine: Updates and sign-in**. Branch off the latest `rebuild/canvas` (main merged back after v15.0.0), PR into it, `[skip release]`, `npm run check` on the exact pushed tree. Liam wants each fix PR merged as soon as its check passes.
Evidence: `docs/audit/run-2/areas/area-e/index.md` (Run 1 table: E-3, E-9, E-10, E-12, E-15 partly fixed; new E2-1..E2-8), scripts `run-2/scripts/E/`, proof `run-2/proof/E/`. No majors.

**Files:** main process and common (`src/main/**` outside editor/handoff, `src/common/utils/redact.ts`, `relay/`), plus `src/renderer/src/shared/utils/persist.ts` for E2-4's result handling. The Export row wording for failures (E2-1's renderer half) is in the Export and History brief.

1. **Settings safety gaps (E-3 partly, E2-3, E2-4 minor)** With no `.bak`, a deleted file, `{}` or only unknown keys, the app boots empty and says nothing: when the main file is missing or empty but the user clearly had data before (a `.bak`, `.corrupt-*` file, or userData contents), restore or say so in one line. E2-4: a value over the 2 MB cap (about 6,500 bank moments) is refused and the renderer ignores the refusal, so it's lost on relaunch: raise the cap to a size a multi-year bank fits in, and have `persist.ts` surface a refused write (one line, nothing silently dropped). Test both.
2. **Crash loop (E2-2 minor)** A second renderer crash within 60 s leaves a blank window. Always show the crash screen (static fallback page if the renderer keeps dying).
3. **Errors (E-9 partly, E2-1 engine half, E2-5 polish)** Classify removed video, bot check ("Sign in to confirm you're not a bot"), 403 and 429 with their own codes so the row can say the real cause; nothing should claim "updating its download tools" unless a tool update really runs. E2-5: a bad file name or empty data is not "That folder can't be used".
4. **Reports (E2-6, E2-7 polish; E-10 partly, E2-8)** A valid report can exceed the relay's 32 KB cap (37/33/84 KB seen): trim the log to fit before sending, never fail on size. Send old `clipper.pendingReports` entries once (migrate into the new queue). Redaction: UNC paths and the E-10 shapes still leaking (E.md).
5. **E-12, E-15 (partly fixed)** Finish the remaining items listed in E.md's Run 1 table.

Before release (Liam's action, not code): deploy the relay Worker, set `GITHUB_TOKEN`, put the address in `relayConfig.ts` (steps in docs/plans/relay-setup-steps.md). Until then every report is only queued.

Definition of done: each fixed with a test and a **negative control** listed in the PR body; reply to Planning: Full functional audit with the PR link.
