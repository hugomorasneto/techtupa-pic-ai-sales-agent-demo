# Security and privacy

Use fictional text only. The interface stores accepted requests in this browser profile until reset or site data deletion. People sharing a browser profile can read that history. Use separate profiles for independent visitors. Reset is a logical workspace reset, not secure deletion from a device.

The review application uses local assets, no analytics, no remote API and no credentials. The static build uses a file allowlist. Its content policy disallows outbound connections, object embeds and form submissions. Serve the static files on an isolated HTTPS origin. Apply a response policy with frame-ancestors 'none' as in the local server. Never serve the repository root or working directories.

The database harness creates a disposable network-isolated Docker container. Keep the exercise local. Browser data and demo capability checks cannot enforce real account security. Never attach the app to live services.

Report concerns privately to the repository owner. Include a synthetic reproduction and affected version. Do not include credentials, real contact information or production records.
