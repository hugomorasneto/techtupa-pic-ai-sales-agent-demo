# Architecture and integration contracts

## 1 · System architecture

~~~mermaid
flowchart LR
  UI[English workspace] --> Command[Versioned command]
  Command --> Engine[Domain rules]
  Engine --> Adapter[Local interpretation adapter]
  Adapter --> Check[Validate output]
  Check --> Engine
  Sample[Synthetic listings and offer] --> Engine
  Engine --> CRM[Built-in CRM and draft state]
  CRM --> DB[(IndexedDB)]
  DB --> UI
~~~

[The store](../src/store.js) reads the latest version in a read/write transaction and executes a synchronous transition on a clone. A failed command aborts the write. A stale tab reloads the saved record and keeps the typed text. Reset advances the revision, preventing an older tab from restoring cleared records. Views also carry a revision. The browser implementation models workflow behavior on a trusted demo device. It provides no server authorization.

## 2 · Agent conversation

~~~mermaid
sequenceDiagram
  actor Reviewer
  participant UI
  participant A as Local provider fixture
  participant D as Domain
  participant S as IndexedDB
  Reviewer->>UI: Find three meal suppliers
  UI->>D: Ask with expected revision
  D->>A: Role, previous scope, message
  A-->>D: Completed envelope with five fields
  D->>D: Validate structure and capability
  D->>S: Save incomplete scope and question
  UI-->>Reviewer: Which cities?
  Reviewer->>UI: Canoas and Gravataí
  UI->>D: Ask with updated revision
  D->>A: Scope and new message
  A-->>D: Cities and state, other fields null
  D->>S: Merge explicit fields and save
  UI-->>Reviewer: Review scope and confirm sample
~~~

The original interpreter uses a structured response and can call a configured model. This [sanitized adapter](../src/provider.js) builds the request in memory. Run this command for complete, executable request and response examples.

~~~sh
node --input-type=module -e "import {request,fixture} from './src/provider.js';const r=request('Find three meal suppliers');console.log(JSON.stringify([r,fixture(r)],null,2))"
~~~

Example user payload and decoded response for the follow-up turn

~~~json
{"profile":"Astrid","scope":{"kind":"new","niche":"Meal delivery","count":3},"message":"Canoas and Gravataí"}
~~~

~~~json
{"intent":"clarify","niche":null,"cities":["Canoas","Gravataí"],"state":"RS","count":null}
~~~

The adapter requires a completed envelope with one output text and an exact five-field object. It restricts values to the fixture geography, one business type and integer limits from one to five. Null fields retain context. The provider has no permission to write. The domain checks new or saved research capability. A new request only prepares a brief. Clicking **Qualify saved sample** explicitly chooses reuse. The demo requires geography even for reuse and infers RS from known cities. The original supports more flexible source selection, provider settings, costs and scheduling.

## 3 · Qualification and CRM integration

~~~mermaid
flowchart TD
  Sample[Confirmed synthetic sample] --> F{Matching city and type?}
  F -->|No| Skip[Exclude]
  F -->|Yes| Q{Meal offer, evidence, format and contact?}
  Q -->|No| Review[Manual review, no lead]
  Q -->|Yes| Match{Existing CRM reference?}
  Match -->|Yes| Reuse[Reuse L-104]
  Match -->|No| Create[Create L-105]
  Reuse --> Link[Attach verified sample email, source and draft]
  Create --> Link
  Link --> Human[Operator reviews unsent message]
~~~

A listing must have an attributable menu statement, an eligible meal format such as kits, frozen bundles, combos or scheduled orders, and a conflict-free address. Format tags and verification are supplied by the sample. No website or mailbox is checked. Company IDs link records inside this three-company fixture. There is no score. The production rules also handle source validity, ambiguous identities, several channels and follow-up work.

## 4 · Commercial proposal lifecycle

~~~mermaid
flowchart LR
  I[Explicit simulated interest] --> A[Proposal request]
  A --> P{Enabled and active lead in delivery?}
  P -->|No| Stop[Ask for correction]
  P -->|Yes| O{One current product offer?}
  O -->|No| Stop
  O -->|Yes| D{Matching draft?}
  D -->|Yes| Open[Reopen]
  D -->|No| Save[Save price and scope snapshot]
  Open --> End[Human review]
  Save --> End
~~~

[The handler](../src/domain.js) matches a full name or selected lead and rejects unknown targets. The demo requires simulated interest to illustrate the handoff. It supports one current offer and a single draft per company. The product can prompt for a choice among eligible leads, offers or drafts and has a proposal editor. The demo stops before editing or sending. The history records one creation even when the conversation contains several requests.

## 5 · Simplified relational model

~~~mermaid
erDiagram
  AGENTS ||--o{ LEADS : handles
  LISTINGS ||--o{ LEADS : qualifies
  LEADS ||--o{ PROPOSALS : owns
  OFFERS ||--o{ PROPOSALS : prices
  LEADS {
    uuid visitor PK
    text company PK
    text agent FK
    text product
    boolean interested
  }
  PROPOSALS {
    uuid id PK
    uuid visitor FK
    text company FK
    text offer FK
    numeric monthly_brl
    text status
  }
~~~

This is the [separate SQL exercise](supabase-implementation.md). Browser state additionally includes account references, messages and timeline entries. SQL uses generated proposal IDs. Matching business keys establish parity across the examples.

## 6 · Production and demo boundaries

~~~mermaid
flowchart TB
  subgraph Original["Original PIC · private"]
    Owner[Authorized operator] --> Server[Server checks and Edge interpreter]
    Server --> Model[Configured AI provider]
    Server --> PG[(Supabase and CRM)]
    Jobs[Authorized orchestration] --> PG
  end
  subgraph Browser["Standalone browser · no external transport"]
    Parser[English fixture] --> JS[Rules and synthetic CRM]
    JS --> Local[(Browser profile)]
  end
  subgraph Verification["Independent local tests"]
    Deno[Deno handler] --> Adapter[Same English adapter]
    Psql[Authenticated test subjects] --> Isolated[(Disposable Supabase Postgres)]
  end
~~~

No bridge connects these three environments. A server controls authoritative actions in PIC. Neither a model response nor an enabled UI button represents permission to spend, contact a buyer or publish terms.
