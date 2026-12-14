# Verification · V3

[Public deployment](https://github.com/hugomorasneto/techtupa-pic-ai-sales-agent-demo/actions/runs/49236539266) · [Pilot inputs, expectations, receipts and state](evaluation.md) · [Current runs](https://github.com/hugomorasneto/techtupa-pic-ai-sales-agent-demo/actions/workflows/check.yml)

~~~sh
npm ci
npm run lint
npm run build
npm test
npm run test:edge
npm run test:db
npx playwright install chromium --only-shell
npm run test:e2e
npm audit
~~~

Use Node 24 and Docker. Run npm run labs and then npm run test:integration in another shell. Standard CI never requests paid inference.

| Verification | Result |
|---|---|
| Static build, lint and audit | Passed. Zero npm findings at review time. |
| Node and Deno | 36 Node tests and two Deno tests passed. Includes malformed outputs, domain checks, usage, timeout and late replay. |
| PostgreSQL | 55 pgTAP assertions across the original 14, V2’s 17 and V3’s 24. Six clients competed for a single remaining public reservation. Exactly one succeeded. |
| Browser | 10 Chromium tests across 1440, 390 and 320 px, including axe, keyboard, stale tabs, double submission, refresh during generation, lost response and fallback. |
| Local integration | Deno, PostgREST and disposable Supabase. A stale tab conflicted, an independent visitor reset and a single draft persisted. |
| Cloud | Both migrations verified. Nine RLS tables, service-only RPC, independent sessions, stale 409, replay, reset and two paid workspaces each with one P-104. |
| Public site | All 13 assets matched the deployed build. Guided journeys before paid activation passed at all three widths with reload, one creation and no targeted axe violations. Live eligibility verified at all widths. The public desktop recording completed six real model turns. |
| Real model evaluation | V2 initially passed 12/16 with errors in geography, evidence and quantity, plus a misleading identifier. V3 passed the full 16 and six additional criteria once. All eight tools ran. Seven cases were refused without inference. No paid retries. |

The hosted pilot used the same policy with operator-selected workspaces. [The original harness](../tools/evaluate.js) documents the 16-case baseline for supervised V2 runs. It does not authorize public spending. [The new tests](../tests/public.test.js) inject fixtures. Removing the late replay return initially preserved the no-charge assertion but lost the successful response. The strengthened regression now fails on that mutation and passes with the guard restored.

Browser plugin not available. The project used Playwright Chromium and Chrome DevTools. A first external axe invocation required an explicit browser context. One subsequent wait expired. A repeat with per-step HTTP status observation completed at all widths. A cold-load trace showed LCP 1.688 s and CLS 0.00 versus 0.213 s and 0.00 on V2. The new workspace waits for server issuance. These are single lab samples. Mobile Lighthouse accessibility scored 100. No physical devices, field INP data or full assistive technology audit.
