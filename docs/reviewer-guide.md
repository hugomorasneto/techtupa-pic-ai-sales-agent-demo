# Review one opportunity

The default path takes six actions to the first draft. No account or personal details are needed. Text is prefilled for convenience. Edit it or press Enter.

| Recording | Try it | What to check |
| --- | --- | --- |
| 00:00–00:13 | Read Astrid’s role and open **How this demo works** if needed. | Simulated AI and synthetic business data are identified. |
| 00:14–00:22 | Submit the meal delivery request. | The search lacks a location. The requested limit remains three. |
| 00:23–00:32 | Submit Canoas and Gravataí. | [The brief](screenshots/scope.png) shows both cities in RS. |
| 00:33–00:45 | Choose **Qualify saved sample**. | [Two pass](screenshots/qualification.png). Harbor Lunch lacks contact and qualifying evidence. |
| 00:46–00:57 | Open Green Table Kitchen. | [CRM record](screenshots/crm.png) A-104 / L-104 has a menu source, a synthetic email and a draft. |
| 00:58–01:03 | Simulate interest. | The same lead records a fictional first contact and outcome. |
| 01:04–01:12 | Submit the proposal request. | [P-104](screenshots/proposal.png) has illustrative monthly terms and remains a draft. |
| 01:13–01:19 | Ask again. | The reply says “Reopened P-104”. The saved proposal references L-104. |

## Check beyond the video

1. Refresh the page. Open **CRM lead L-104** and count the single draft event.
2. Return to the results and open Fresh Route Meals. It has a newly created lead, L-105. Interest on L-104 does not transfer.
3. Try “Send an email”. The error leaves the current record intact. **Use example** restores the suggested request.
4. Start a separate browser profile and check the initial state. In the original profile, use **Reset demo**. An older tab must reload or reconcile its stale version before a new write.
5. Ask “Find two meal suppliers in Gravatai”. Only one sample listing matches. The limit is a maximum.

For local database verification, follow [Supabase implementation](supabase-implementation.md).
