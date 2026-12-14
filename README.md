# Tech Tupã PIC · Astrid AI Sales Agent

**[Try Astrid](https://hugomorasneto.github.io/techtupa-pic-ai-sales-agent-demo/)** · [Reviewer guide](docs/reviewer-guide.md) · [Technical proof](docs/Tech-Tupa-PIC-Astrid-Technical-Proof-EN-V3.pdf) · [22 observed cases](docs/evaluation.md) · [Actions](https://github.com/hugomorasneto/techtupa-pic-ai-sales-agent-demo/actions/workflows/check.yml)

**Hugo Moraes Neto** · Founder & Product Lead | AI & Digital Products · Tech Tupã

Which kitchen takes advance orders? Ask Astrid to check three fictional listings, inspect the menu evidence and open a qualified lead. A person decides whether to simulate interest. Request a proposal twice and verify that **P-104 stays on L-104 with one creation event**. Nothing is sent.

[![The same proposal reopened on Green Table Kitchen’s account](docs/screenshots/cover.png)](https://hugomorasneto.github.io/techtupa-pic-ai-sales-agent-demo/)

## Try one deal

1. Submit the editable example. Add Canoas and Gravataí when asked. If guided, choose **Qualify saved sample**.
2. Try “Why did Green Table Kitchen qualify?” or open its CRM record. Check the unsent email.
3. Simulate interest. Submit the proposal request twice. Reload the same tab.
4. Expand **Agent Activity → Technical details** for tool names, validation, time, model and actual tokens on live turns.

No account required. Use fictional input only. When available, OpenAI interprets the request and calls tools through a Supabase Edge Function. The server enforces the commercial rules and formats grounded replies. The workspace expires after 24 hours. Limits can switch the experience to guided mode. The [standalone guided option](https://hugomorasneto.github.io/techtupa-pic-ai-sales-agent-demo/?guided=1) uses IndexedDB.

The previous PIC case covered source quality. This proof follows a conversation into a built-in CRM, through a human decision to a recoverable draft. [Hugo led the product work](docs/authorship.md). This independent reconstruction and its media were AI-assisted.

## Reproduce the free checks

~~~sh
npm ci
npm run build
npm start
~~~

Use Node 24. Open [the standalone demo](http://127.0.0.1:4186/pic-agents/). For a disposable database use npm run labs with Docker. Follow [testing](docs/testing.md) for all checks.

[Architecture](docs/architecture.md) · [Tools](docs/agent-tools.md) · [OpenAI](docs/openai-integration.md) · [Supabase](docs/supabase-implementation.md) · [CRM](docs/crm-integration.md) · [Costs](docs/cost-controls.md) · [Boundaries](docs/demo-limitations.md) · [Skills](docs/skills-evidence.md) · [Media](docs/media.md) · [Security](SECURITY.md) · [Rights](RIGHTS.md)
