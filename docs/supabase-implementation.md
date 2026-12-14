# Reproduce the database evidence

Run `npm run test:db` with Docker available. The [runner](../tools/db.js) uses the official Supabase Postgres image tagged 17.11.0.006, no exposed ports, no network, no host mounts and a unique disposable container. Docker may need to pull the image first. The container permits local test connections only within its isolated environment. The script stops its own container on exit. It does not accept a remote database URL.

- [Migration](../supabase/migrations/20261214000100_sales.sql) creates the proof schema and one authenticated RPC. Tables use RLS. Private catalogs have no browser grants. Leads and proposals have select-only policies matching the subject from auth.uid().
- [Fixtures](../supabase/seed.sql) include an old plan and an unrelated product. A partial unique index permits one current offer per product.
- [pgTAP](../supabase/tests/proof.sql) changes roles and test subject claims in a transaction. These claims stand in for verified authentication. No login or hosted token verification is tested.
- A second phase races six independent SQL sessions against a single interested lead. A row lock serializes draft resolution. Composite foreign keys enforce product and owner consistency. The unique visitor, company and offer tuple prevents duplicate inserts. One row remains after reconnecting.

The restricted definer function uses an empty search path, qualified objects, explicit execute privileges and subject checks on every mutation. It never accepts visitor identity from the request. Direct writes are denied. Database catalog access stays private. Run the exercise only on synthetic fixtures.

~~~sql
-- Example calls inside the authenticated test context in proof.sql
select public.proof_step('qualify','GT');
select public.proof_step('interest','GT');
select public.proof_step('draft','GT');
select public.proof_step('draft','GT');
~~~

The [Edge handler](../supabase/functions/interpret/index.js) accepts POST with a message and optional previous request. It reinterprets the previous request and returns a bounded scope. Run `npm run test:edge` to test this handler under Deno, including rejection of additional capability fields. It has no service key, remote route or database connection. This is a contract exercise, not a deployed function.

The [Supabase RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security) and [database function guide](https://supabase.com/docs/guides/database/functions) provide background. Local tests establish the claims in this repository.
