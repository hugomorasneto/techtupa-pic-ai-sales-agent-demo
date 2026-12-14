# Eight server tools

[useTool](../supabase/functions/astrid/agent.js) validates exact arguments. Company values GT, FR and HL are catalog identifiers. The domain checks whether they are in the delivered results. A human records interest outside the tool set.

| Function | Input | Observable effect |
| --- | --- | --- |
| search_saved_opportunities | cities, count 1–5, weekly flag | Ask for missing geography or qualify matching listings, creating or reusing leads. The fixture already orders weekly kits first. |
| get_qualification_evidence | company | Return source, contact and meal format, or explain missing evidence. |
| get_crm_lead | company | Show the qualified account, reference and interest. |
| get_commercial_history | company | Open that lead’s timeline. |
| prepare_contact_draft | company | Retrieve the first unsent email prepared at qualification. |
| get_available_offers | none | Check the single current product plan. |
| prepare_proposal_draft | company | Require an explicit request, selected interested lead and current plan. Create or recover the same draft. |
| get_proposal_draft | company | Retrieve without creating. |

No arbitrary SQL, external destination, administrative action, discount or transport tool exists. The server reads current terms alongside the session, then checks the full offer snapshot for a new draft in the save transaction.

All eight tools were observed in the [V3 hosted evaluation](evaluation.md). The public activity panel distinguishes validated calls from blocked actions and records elapsed time before the final workspace write.
