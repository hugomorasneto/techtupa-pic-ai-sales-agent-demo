# Verification · 14 December 2026

| Check | Observed result |
| --- | --- |
| npm run lint, npm run build, npm audit | PASS. ESLint, static build and zero known npm vulnerabilities at check time. |
| npm test | PASS. 31 Node tests including original sales behavior, A–I variations, strict tools, invalid outputs, timeouts, usage, outages, missing key and access checks. |
| npm run test:edge | PASS. Deno checks both handlers and runs two V1 interpretation tests. |
| npm run test:db | PASS. 17 V2 and 14 legacy pgTAP assertions. A six-session budget race admits one reservation. Reset and unknown cost preserve the allowance. The separate V1 draft race yields one stored ID. |
| npm run test:e2e | PASS. Seven Playwright tests at 1440, 390 and 320 px including keyboard, focus, axe, input escaping, history, reset, two tabs and separate profiles. |
| npm run test:integration | PASS against npm run labs. The Deno handler, PostgREST and a disposable Supabase database serve the browser. Two tabs compete, one draft persists, a second visitor resets independently and expanded activity passes the targeted axe checks. |
| Restricted Cloud | PASS. Hosted function, private schemas, access denial, saved P-104, version conflict, replay and independent session. Guided mode only. |
| Hosted CI and release | [Check the status for each revision](https://github.com/hugomorasneto/techtupa-pic-ai-sales-agent-demo/actions/workflows/check.yml). Deployment requires a successful main branch run. |
| Physical mobile and full screen-reader audit | Not performed. |

Browser plugin not available. The project’s Playwright setup uses Chromium. No uncaught application errors or unexpected requests were observed in the standard journey. These checks do not certify WCAG compliance.

## Real model evaluation

The initial 16 turns passed 12 automated criteria and failed four. The model guessed the missing cities, selected the wrong evidence for the review case, omitted the missing contact and failed to update the quantity for “a pair”. A further manual finding was confusion between company codes and lead references. A broad geography request also triggered an unnecessary in-sample lookup. The stricter server now guards missing geography, uses the review case and standardizes incomplete evidence. Explicit scope edits can constrain the first tool. Recognized prohibited actions disable tools.

Two live retests passed. One required a question before returning companies. The other combined a pair in Canoas and identification of the incomplete listing, returning two companies and the missing evidence for Harbor Lunch. The six-turn recording subsequently retrieved the scope, account evidence and history, created P-104 and recovered it. This is targeted confirmation. The complete original 16 cases were not rerun. See [the evaluation harness](../tools/evaluate.js) and [usage](cost-controls.md).

Initial engineering failures included a lock privilege mismatch, a blocked local port, guided requests incorrectly asking for AI and variable-size capture frames affecting encoding. Each was corrected and the affected checks passed on repeat. Standard CI uses no paid provider.
