# Tech Tupã PIC · Astrid AI Sales Agent

[![Green Table Kitchen’s proposal in the PIC workspace](docs/screenshots/cover.png)](https://hugomorasneto.github.io/techtupa-pic-ai-sales-agent-demo/)

**[Open the guided demo](https://hugomorasneto.github.io/techtupa-pic-ai-sales-agent-demo/)** · [Reviewer guide](docs/reviewer-guide.md) · [Technical proof (PDF)](docs/Tech-Tupa-PIC-Astrid-Technical-Proof-EN-V2.pdf) · [Automated checks](https://github.com/hugomorasneto/techtupa-pic-ai-sales-agent-demo/actions/workflows/check.yml)

Which meal suppliers take preorders? Which account should receive a proposal? Ask Astrid, check the menu evidence and record a fictional buyer’s interest. Request the proposal twice. **P-104 stays linked to L-104**, with one creation event and no delivery.

This is an independent English evaluation of the commercial handoff in Tech Tupã’s Commercial Intelligence Platform. The previous PIC proof covered supplier sources and retry behavior. [Hugo Moraes Neto led the product work](docs/authorship.md). The implementation and media were AI-assisted.

## Try Astrid in your browser

[Start the guided demo](https://hugomorasneto.github.io/techtupa-pic-ai-sales-agent-demo/) without signing in. Submit both suggested messages, choose **Qualify saved sample** and open Green Table Kitchen. Simulate interest and request a proposal twice. Reload to check that the same proposal remains. Reset when you finish.

This public edition uses a local parser and stores fictional records in your browser. It makes no OpenAI or Supabase requests. The [recorded activity](docs/screenshots/activity.png) comes from a separate supervised run with a real model.

## Run the guided edition locally

Use Node 24 and npm. No key or login required.

~~~sh
npm ci
npm run build
npm start
~~~

Open [the browser edition](http://127.0.0.1:4186/pic-agents/). Submit the two editable suggestions, choose **Qualify saved sample**, open Green Table’s CRM lead, simulate interest and submit the proposal request. Repeat and reload. Use fictional text only.

For the database edition, run **npm run labs** instead of npm start with Docker available. Wait for the [integrated workspace](http://127.0.0.1:4188/pic-agents/). This starts a disposable Supabase Postgres container, PostgREST and the Deno function on loopback. Stop with Ctrl+C. See [database setup](docs/supabase-implementation.md).

| Evidence | Interpretation | Persistence |
| --- | --- | --- |
| Standalone build | Guided parser | IndexedDB per browser profile |
| Local integrated build | Guided by default | Supabase Postgres |
| Recorded V2 journey | Live OpenAI GPT-5.4 mini with function calls | Local Supabase Postgres |
| Restricted cloud check | Guided, paid inference disabled | Supabase Cloud, deployed Edge Function |

The [reviewer guide](docs/reviewer-guide.md) pairs the recording with reproducible steps. The [activity screenshot](docs/screenshots/activity.png) shows actual provider usage.

## Verify the evidence

~~~sh
npm run lint
npm test
npm run test:edge
npm run test:db
npx playwright install chromium --only-shell
npm run test:e2e
npm audit
~~~

With the local guided stack running, run **npm run test:integration** in a second terminal. No standard test calls OpenAI. See [test results](docs/testing.md), [skill matrix](docs/skills-evidence.md), [architecture](docs/architecture.md), [CRM](docs/crm-integration.md), [tools](docs/agent-tools.md), [OpenAI](docs/openai-integration.md), [cost controls](docs/cost-controls.md), [limitations](docs/demo-limitations.md) and [media](docs/media.md).

[Security](SECURITY.md) · [Rights and notices](RIGHTS.md) · [Tech Tupã portfolio](https://techtupa.com.br/en/projects/)
