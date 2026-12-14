# Tech Tupã PIC · AI Sales Agent

[![A draft proposal linked to a sales lead](docs/screenshots/cover.png)](docs/reviewer-guide.md)

A meal supplier advertises weekly kits. Should a salesperson approach it? If the buyer asks for a proposal, which CRM record and terms should the team use?

This English evaluation edition follows **Astrid**, a sales assistant in Tech Tupã’s Commercial Intelligence Platform (PIC). Start with a request, add the missing cities, check two qualifying businesses and one exception, then turn a simulated expression of interest into a draft. The result is **P-104 for lead L-104**. You can reopen it and inspect its history.

**Live demo** · Publication pending. [Run the local edition](http://127.0.0.1:4186/pic-agents/) after starting the server.

**Video walkthrough** · The companion English recording runs about 80 seconds. Public hosting is pending. [Follow the same steps](docs/reviewer-guide.md) or [recreate the recording](docs/media.md).

## Quick start

Use Node.js 24 and npm. No credentials, database or environment file are needed for the browser edition.

~~~sh
npm ci
npm run build
npm start
~~~

Open [the local workspace](http://127.0.0.1:4186/pic-agents/). The example text is editable. Submit it, accept or replace the suggested cities, then choose **Qualify saved sample**. Open Green Table Kitchen. Simulate interest and ask for a proposal. Try **Only Canoas** before qualification to see a smaller set.

For local development, edit [src](src), rebuild and refresh. The static server binds to loopback. An optional port can be passed with `npm start -- 4187`. Each origin and browser profile has its own IndexedDB workspace. Tabs in the same profile share records. **Reset demo** clears that workspace. Use fictional input only.

## What runs

| Layer | Reviewer experience | Implementation |
| --- | --- | --- |
| Interpretation | A missing location prompts a follow-up. Adjusting cities preserves the limit. | [Structured request, simulated output and strict validation](src/provider.js) |
| Qualification | Read the evidence behind each decision. | [Synthetic listings and current offer](src/sample.js) and [domain rules](src/domain.js) |
| Built-in CRM | Check a reused lead, a new one and an unsent email. | [Workspace](src/app.js) and [transactional state](src/store.js) |
| Commercial proposal | Match a qualified lead and current offer, then recover a draft. | [Domain transitions](src/domain.js) |
| Supabase exercise | Inspect the same decision boundaries in a separate local database. | [SQL migration](supabase/migrations/20261214000100_sales.sql), [Deno handler](supabase/functions/interpret/index.js) and [database tests](supabase/tests/proof.sql) |

The original PIC can use AI-assisted interpretation behind server authorization. This reconstruction uses a bounded English parser, fictional menu evidence and a simulated buyer response. It makes no model, research or delivery calls. The CRM belongs to PIC. No external CRM or ERP is connected. The public-facing app cannot send email, publish proposals, run background jobs or access production data.

## Verification

~~~sh
npm run lint
npm test
npx playwright install chromium --only-shell
npm run test:e2e
npm run test:edge
npm run test:db
~~~

The last command requires Docker and runs a disposable Supabase Postgres container. The Edge contract runs under Deno. See [test results](docs/testing.md), [database scope](docs/supabase-implementation.md), [six diagrams and contracts](docs/architecture.md) and the [skills matrix](docs/skills-evidence.md). A validation [workflow](.github/workflows/check.yml) is supplied for future CI.

## Origin and rights

**Hugo Moraes Neto** led product design at Tech Tupã and contributed to the agent workflow. See [authorship and AI assistance](docs/authorship.md) and the [public product portfolio](https://techtupa.com.br/en/projects/). This is a different module of the same private PIC product previously demonstrated through supplier source checks. This edition focuses on the commercial handoff and human review.

[Security and privacy](SECURITY.md) · [Rights and third-party notices](RIGHTS.md)
