# Live inference

The server calls the official [Responses API](https://developers.openai.com/api/docs/guides/function-calling) using GPT-5.4 mini, no provider conversation state, strict functions, nonparallel tool calls and a [structured text reply](https://developers.openai.com/api/docs/guides/structured-outputs). It supplies the current filters, selected account, eligibility, draft references and up to four short prior messages. The [handler](../supabase/functions/astrid/index.js) rejects extra operations. The [loop](../supabase/functions/astrid/agent.js) returns function outputs under the corresponding call ID and charges usage even on failure.

LIVE_AI means the model completed a turn. GUIDED_DEMO runs the bounded parser. AUTOMATED_TEST injects fixtures at the transport boundary. CRM clicks are operator actions. The app constrains tool choice for clear searches and evidence requests, disables tools for recognized prohibited actions and lets the model select in other cases. The server standardizes certain replies, including missing location, incomplete evidence and recovery. This is a hybrid system. Model wording is not an authorization decision.

## Supervised reproduction

Only after separate approval, pipe a dedicated credential from a secure local helper into node tools/labs.js --supervised via stdin. Never paste a credential into a shell or a file. Start with work/labs-control set to guided. Set the marker to test for node tools/evaluate.js --authorized and its optional --recheck, or record for a supervised recording. Wait for the mode change before opening a fresh profile. Use report to export aggregate run data into ignored work storage. Set stop afterwards. The allowance lives in the disposable database. Never restart to bypass a limit. Reconcile prior usage before another approved batch.

PIC_MODEL accepts the configured alias or the dated snapshot only. A new model requires renewed price validation, compatible schemas and caps. The restricted deployed handler never selects a paid purpose. No standard test or CI workflow enables one.
