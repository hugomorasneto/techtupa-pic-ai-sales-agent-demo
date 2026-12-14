# From a conversation to a proposal

The [public workspace](https://hugomorasneto.github.io/techtupa-pic-ai-sales-agent-demo/) uses the existing static site and a hosted, origin-checked endpoint. No proxy, account or DNS change is required. The service never connects to the original product. Only the demo's three synthetic menu listings and current offer are available.

## 1. Components

~~~mermaid
flowchart LR
  P[GitHub Pages] -->|HTTPS POST| E[Astrid Edge Function]
  E -->|Responses| O[OpenAI]
  E -->|Validated command| D[Domain and CRM]
  E -->|Service only| R[PostgREST RPC]
  R --> S[(Private Postgres)]
  P -->|Standalone guided| B[(IndexedDB)]
~~~

## 2. Agent loop

~~~mermaid
sequenceDiagram
 participant V as Reviewer
 participant E as Edge
 participant M as GPT-5.4 mini
 participant T as Business tools
 V->>E: Request and saved revision
 E->>E: Check domain, session and allowance
 E->>M: Bounded context and strict schemas
 loop Up to four tools
   M->>E: Function name and arguments
   E->>T: Check arguments and predicates
   T-->>E: Structured result
   E->>M: Function output with call ID
 end
 M-->>E: Structured response and usage
 E->>E: Reconcile charge, verify facts and save
 E-->>V: Record, answer and action receipt
~~~

## 3. Isolation

~~~mermaid
flowchart TB
 A[Tab A] --> H[Server digest A]
 B[Tab B] --> J[Server digest B]
 H --> U[Workspace A] --> L[Lead A] --> X[Draft A]
 J --> V[Workspace B] --> M[Lead B] --> Y[Draft B]
 U -. usage survives reset .-> R[(Usage ledger)]
 V -. usage survives reset .-> R
~~~

The [connection](../src/connection.js) uses an opaque server-issued capability. The [handler](../supabase/functions/astrid/index.js) sends a digest to the RPC. The browser never chooses a database key. Duplicate tabs may inherit the same capability. Versions protect simultaneous writes. A quota ticket cannot read a workspace.

## 4. Financial decision

~~~mermaid
flowchart LR
 V[Validate] --> C{Quota and budget?}
 C -->|No| G[Guided mode]
 C -->|Yes| R[Reserve USD 0.075]
 R --> M[Call model]
 M --> U{Complete usage?}
 U -->|Yes| T[Settle measured cost]
 U -->|No| H[Keep full hold]
~~~

Settlement is independent of a successful business commit. See [financial controls](cost-controls.md).

## 5. Commercial decision

~~~mermaid
flowchart LR
 A[Quantity and cities] --> B{Evidence and contact?}
 B -->|Missing| C[Manual review]
 B -->|Present| D[Open CRM and first draft]
 D --> E[Human simulates interest]
 E --> F[Validate current offer]
 F --> G{Draft exists?}
 G -->|No| H[Create P-104]
 G -->|Yes| I[Recover P-104]
 H --> J[Human review only]
 I --> J
~~~

The [agent](../supabase/functions/astrid/agent.js) and the [guided interpreter](../supabase/functions/_shared/provider.js) share [commercial transitions](../supabase/functions/_shared/domain.js). The standalone [store](../src/store.js) uses browser transactions. No transport can contact buyers.
