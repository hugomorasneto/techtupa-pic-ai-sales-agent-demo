# Budget and usage

The [official model page](https://developers.openai.com/api/docs/models/gpt-5.4-mini) listed standard text prices of US$0.75 per million input and US$4.50 per million output tokens on 14 December 2026. This estimate uses full input prices, excluding possible cache savings. It is not a billing statement.

| Supervised run | Turns | Input | Output | Estimated USD, rounded up per turn |
| --- | ---: | ---: | ---: | ---: |
| Tests and two follow-ups | 18 | 28,487 | 1,571 | 0.028441 |
| Recording | 6 | 10,734 | 427 | 0.009973 |
| Total | 24 | 39,221 | 1,998 | 0.038414 |

The handler caps messages at 240 characters, serialized requests at 12,000 bytes, outputs at 400 tokens, calls at five and tools at four. A 35-second signal bounds the model loop. Five calls at 16,000 input and 400 output tokens each would cost US$0.069. Each turn reserves US$0.075 including a margin. The input assumption allows protocol overhead and is checked against usage after each response. It is an estimate, not a provider-enforced token cap.

The [SQL gate](../supabase/migrations/20261214060248_astrid.sql) serializes checks. One turn per second per session, ten per visitor, up to three parallel reservations, US$1 per UTC day, US$5 per month and a stricter US$1 cumulative supervised ceiling. The batch also enforces 18 tests and 8 recording turns. A missing receipt keeps the full reservation. Reset does not refund it. The switch defaults off. In production planning, account separately for hosting, database, egress, CI and recovery. Never rely on API alerts alone.
