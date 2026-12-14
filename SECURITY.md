# Security and privacy

Only use fictional business details. Never enter credentials or private information. The standalone guided build uses an origin-scoped browser database. Integrated builds store a bearer in local storage and keep commercial data on the server. Tabs in a profile share access. Reset removes that workspace’s commercial data, including the conversation, while preserving paid usage. Clear local site data on shared devices. Use an isolated HTTPS origin.

The service role bypasses RLS. The Edge function computes a session digest, derives workspace state from storage and validates commands. It never accepts a client-selected database identity. A leaked bearer grants access until expiry. Keep it out of logs. The restricted deployment also requires a separate server capability. The origin check alone cannot authenticate a client. Direct anonymous and authenticated access to the private tables and RPC is denied.

The live path sends short scenario requests and context to OpenAI with storage disabled. Basic text checks cannot detect all sensitive input. Do not infer a data retention guarantee. No tool contacts prospects. Respect provider and hosting policies. Secrets are project-scoped and can be available to other functions. Never deploy unrelated or unreviewed functions to that project.

Serve only dist with the headers in [the preview server](tools/http.js). Before public use, review trusted-proxy configuration, automated abuse prevention, bearer handling, data retention, tenant boundaries and current rates. Keep paid use off until separately authorized. Report concerns privately with synthetic steps, excluding raw headers, credentials and user data.
