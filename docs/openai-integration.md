# Model and application responsibilities

[The server loop](../supabase/functions/astrid/agent.js) calls the [Responses API](https://developers.openai.com/api/docs/guides/function-calling) with gpt-5.4-mini-2026-03-17, store disabled, reasoning effort none, strict JSON output, eight strict function schemas and parallel calls disabled. The context includes current filters, result identifiers, selection, interest, draft references and four truncated conversational messages. Generated function outputs are matched by call ID.

For explicit searches, evidence requests, contact drafts and proposals the server can constrain the first tool. Other requests, including history, account details and pricing, can use automatic choice. The model extracts arguments. The application preserves explicit quantities and missing geography, enforces lead eligibility, checks the offer and restricts account changes. The public answer is composed from verified results after validating the model response. The model does not have unrestricted control of the displayed wording. No private reasoning appears in the UI.

The [public policy](../supabase/functions/astrid/public.js) rejects incompatible requests before inference. A denied action incurs no model call. OpenAI ready indicates server eligibility. Live AI follows a completed model turn. Inspect each activity independently. CRM clicks and guided commands are separate. Hosted inference reads only the dedicated backend credential. Local V2 test and recording purposes have no public authority.

Use the [observations](evaluation.md) to inspect live tool choices. Reproduction costs money and requires separate approval. CI uses deterministic fixtures and never calls OpenAI. See [cost controls](cost-controls.md).
