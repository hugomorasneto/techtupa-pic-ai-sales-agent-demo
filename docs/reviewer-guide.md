# Follow one deal in under two minutes

[Open the guided demo](https://hugomorasneto.github.io/techtupa-pic-ai-sales-agent-demo/) · [Read the technical proof](Tech-Tupa-PIC-Astrid-Technical-Proof-EN-V2.pdf)

The V2 recording uses live AI and local Supabase. The downloadable edition starts in guided mode. Enter each example or edit it. No login is required.

| Video | Try it | Expected result |
| --- | --- | --- |
| 00:02–00:15 | Submit the opening request. | [Location is missing](screenshots/scope.png). The quantity stays at three. |
| 00:16–00:33 | Add Canoas and Gravataí. In guided mode choose **Qualify saved sample**. | [Green Table and Fresh Route qualify](screenshots/qualification.png). Harbor Lunch needs review. |
| 00:34–00:44 | Ask “Why did you select Green Table Kitchen?” | The menu offers weekly kits for preorder. The listing has a contact. |
| 00:45–00:52 | Ask “Show me its commercial history.” | [Lead L-104](screenshots/crm.png) belongs to account A-104. Its email remains a draft. |
| 00:53–00:58 | Simulate interest. | The lead records a fictional outcome. |
| 00:59–01:08 | Submit the draft request. | [P-104](screenshots/proposal.png) carries the current R$149 monthly terms and the same lead. |
| 01:09–01:20 | Request it again. Open **Agent Activity** and **Technical details**. | [The same draft returns](screenshots/recovery.png). The [recorded run](screenshots/activity.png) includes actual model and usage information. |

For a shorter six-action guided path, open Green Table directly after qualification, simulate interest and submit the suggestion. Reload, inspect CRM history and count one creation event. Check L-105 separately. Ask to send a proposal or change the price. Neither action is available. A separate browser profile starts empty. Reset affects only the current workspace.

Try “Keep Canoas and exclude Gravataí”, “A pair of prospects from Canoas” or “Which business is missing enough evidence?” in the appropriate search or result state. Use the [test report](testing.md) for the distinction between deterministic and model-backed evaluations.
