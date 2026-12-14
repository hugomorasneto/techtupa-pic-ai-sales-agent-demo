# Financial controls · 14 December 2026

The [standard text rate](https://developers.openai.com/api/docs/models/gpt-5.4-mini) used for gpt-5.4-mini-2026-03-17 was USD 0.75 per million input tokens and USD 4.50 per million output tokens. All input is counted at full rate. Each turn is rounded up to a microdollar.

| V3 activity | Paid turns | Input | Output | Estimated USD |
|---|---:|---:|---:|---:|
| Pilot, 22 cases including seven pre-model refusals | 15 | 27,118 | 953 | 0.024631 |
| Public recording | 6 | 10,864 | 395 | 0.009928 |
| Reconciled | 21 | 37,982 | 1,348 | 0.034559 |

These are usage-based estimates, excluding possible cache discounts and infrastructure. No invoice was inspected. The pilot and recording used the public ledger. V2 has a separate ledger. No follow-up attempts were used.

## Before a turn

The [Edge handler](../supabase/functions/astrid/index.js) validates a session, message and request revision. The [transaction](../supabase/migrations/20261214072355_astrid_public.sql) serializes eligibility checks and reserves USD 0.075 before any model call. Up to five requests with 16,000 input tokens and 400 output tokens each would cost USD 0.069. The 12,000-byte request bound leaves room for protocol overhead. The input allowance is a conservative assumption checked against receipts, not a provider token cap. Four tool calls maximum. The inference deadline is 35 seconds including initial database work.

## Limits and settlement

The operator policy permits up to USD 0.50 per UTC day and USD 3 per UTC month with a one-minute overlap at boundaries. Each allowance must accommodate the full next reservation. Twelve turns per visitor and 30 per network in rolling 24 hours, a three-second cooldown, one active reservation per session and three system-wide. A browser-family and network bucket also constrains newly issued sessions. Shared networks can reach limits early.

After inference the server accounts for actual tokens before committing the CRM update. Missing usage keeps the full hold. A failed settlement also retains the reservation. A 90-second in-flight window recovers capacity without refunding held amounts. The operator can set the public policy audience to off to block new paid requests. Guided access remains available.

The owner confirmed enforced provider limits for the dedicated key and shared portfolio project. [Provider enforcement](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform) can lag. The backend checks are independent of provider alerts.
