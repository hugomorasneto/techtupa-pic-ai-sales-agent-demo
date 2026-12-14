# Reworkio evidence matrix

Times refer to both 80.64-second editions of Tech-Tupa-PIC-Astrid-Live-AI-Reworkio-EN-V2. [Follow the recording](reviewer-guide.md) and [reproduce the tests](testing.md).

| Skill and capability | Source, function and storage | Test and navigation | Expected → observed and boundary |
| --- | --- | --- | --- |
| AI Agents & Assistants · clarification and tools | [respond and useTool](../supabase/functions/astrid/agent.js), sessions and runs | [Live evaluation](../tools/evaluate.js), [contract tests](../tests/astrid.test.js). 00:02–00:44, ask for three, add cities and ask why. | Preserve count, ask first and retrieve evidence → recorded live search and evidence calls. Initial failures and two retests are documented. No unrestricted autonomy. |
| CRM / ERP Integrations · sales handoff | [handle and qualifies](../supabase/functions/_shared/domain.js), leads and drafts | [Integrated test](../tests/integrated.js). 00:45–01:08, show history, simulate interest and request a draft. | Reference L-104 → P-104 observed on the same account. Built-in CRM only. |
| System Integration · tool loop and recovery | [createHandler](../supabase/functions/astrid/index.js), [remote](../src/connection.js), PostgREST and pic_astrid | [Browser to SQL](../tests/integrated.js). 01:09–01:20, repeat and inspect activity. | Reopen without duplication → one draft and real token counts. The live recording used local storage on the database server. No webhook. |
| Supabase · session isolation and persistence | [pic_astrid RPC](../supabase/migrations/20261214060248_astrid.sql), private tables and RLS | [SQL tests](../supabase/tests/astrid.sql). 01:13–01:20 shows local persistence. Reload, replay and compare profiles. | Separate records → one saved draft and empty second session also checked in restricted Cloud. Cloud AI off. |
| Automated Testing · regressions | [Node and transport tests](../tests/astrid.test.js), [browser journeys](../tests/browser/journey.spec.js), [race runner](../tools/db.js) | Reproduce 00:53–01:20, then run tests. | One creation and a stale-write rejection → verified locally. [Check the hosted run](https://github.com/hugomorasneto/techtupa-pic-ai-sales-agent-demo/actions/workflows/check.yml). |
| SQL · concurrent writes | [RPC and composite keys](../supabase/migrations/20261214060248_astrid.sql), runs, offers, leads and drafts | [Race runner](../tools/db.js). 01:09 illustrates reuse. Test separately. | One reservation under the last allowance → verified with six clients. The separate V1 race covers six concurrent draft requests. |

The previous PIC proof addressed source quality and retry processing. This case follows a human sales decision. The [original product comparison](authorship.md) explains the independent reconstruction.
