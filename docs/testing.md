# Local verification report

Run from the root after npm ci. Local run on 14 December 2026 using Node 24 and headless Chromium. A fresh synthetic context is created for each browser test. Status describes this review edition only.

| Status | Command | Purpose and observed result | Scope |
| --- | --- | --- | --- |
| PASS | npm run lint | ESLint completed with no errors. | JavaScript sources and tests |
| PASS | npm run build | Fresh static assets include the app, font and icon notices. | [Build allowlist](../tools/build.js) |
| PASS | npm test | 13 tests. Scope correction, unsupported locations and actions, malformed responses, capability checks, eligibility, CRM reuse, current offer, draft replay and reset. | [Domain and adapter tests](../tests/sales.test.js) |
| PASS | npm run test:e2e | 7 tests. Full journey at 1440, 390 and 320 pixels, two stale tabs, separate visitors, keyboard, escaped text, errors, reset, reload and shortcuts. No unexpected requests, console errors or uncaught exceptions on the main path. | [Browser tests](../tests/browser/journey.spec.js) |
| PASS | npm run test:edge | 2 Deno tests. POST context works and unsupported methods or capabilities are rejected. | [Edge tests](../supabase/functions/interpret/edge.test.js) |
| PASS | npm run test:db | 14 pgTAP assertions and a six-client race. A second subject cannot read or mutate the first subject’s record. One draft persists after six requests. | [Database tests](../supabase/tests/proof.sql) and [concurrency runner](../tools/db.js) |
| PASS | npm audit | No known dependency vulnerabilities reported at the time of the local check. | Point-in-time dependency check |
| NOT RUN | Hosted CI | No remote workflow run has been requested. | [Prepared workflow](../.github/workflows/check.yml) |
| NOT RUN | Production, paid services, outbound delivery and live inference | Outside the review environment. | No credentials or live customer actions |
| NOT RUN | Full assistive-technology and physical-device audit | Keyboard interaction, responsive emulation and targeted axe checks were exercised. | No certification of WCAG compliance |

The first extended browser run completed its assertions but stalled while stopping a child server. The test harness now starts and closes its own HTTP listener in [global setup](../tests/serve.js). The seven-test rerun finished normally in 15 seconds. No unresolved test failures were observed.

The UI checks use Playwright directly. The optional Browser plugin was unavailable. They verify the application paths above, not the original product or the accuracy of an AI model. The recorded walkthrough is described in [media production](media.md).
