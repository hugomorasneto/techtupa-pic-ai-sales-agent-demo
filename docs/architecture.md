# How a request becomes a draft

~~~mermaid
sequenceDiagram
  participant UI as English workspace
  participant E as Astrid Edge handler
  participant DB as PostgREST / PostgreSQL
  participant AI as OpenAI Responses
  UI->>E: Bearer, revision, request ID and command
  E->>DB: Read by session digest
  opt Supervised model turn
    E->>DB: Reserve spend under transaction lock
    E->>AI: Bounded context and eight tool schemas
    loop Up to four calls
      AI-->>E: Function name and arguments
      E->>E: Validate, apply domain rules to working copy
      E->>AI: Function result and call ID
    end
    AI-->>E: Structured English answer and usage
    E->>DB: Settle usage independently of the CRM write
  end
  E->>DB: Check revision and persist workspace, leads and draft atomically
  DB-->>UI: Saved state via handler
~~~

The guided path calls the [same business transitions](../supabase/functions/_shared/domain.js) without a provider request. The standalone [store](../src/store.js) adds browser transaction protection. The [Edge handler](../supabase/functions/astrid/index.js) uses a private service-only RPC through PostgREST. [Tool execution](../supabase/functions/astrid/agent.js) works on the server copy of the saved session and offer. Results become durable only on successful commit. A stale revision rejects the update. An incomplete response leaves the last saved commercial state intact.

~~~mermaid
erDiagram
 SESSIONS ||--o{ LEADS : owns
 COMPANIES ||--o{ LEADS : identifies
 LEADS ||--o| DRAFTS : has
 OFFERS ||--o{ DRAFTS : prices
~~~

Session JSON holds the last 32 messages, search filters, display state, CRM snapshot and recent activity. The transaction also maintains relational records for identity, history, interest, price and product constraints. The server's three saved menu listings are versioned fixtures. Runs retain pseudonymous usage independently of session deletion. Limits apply to this demo only. The private product, its other agents, external research and communication channels have no runtime connection.
