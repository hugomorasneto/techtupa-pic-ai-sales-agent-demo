import { execFileSync, execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const image = "public.ecr.aws/supabase/postgres:17.11.0.006";
const docker = (args, input) =>
  execFileSync("docker", args, {
    encoding: "utf8",
    input,
    stdio: ["pipe", "pipe", "pipe"],
  }).trim();
const name = "pic-proof-" + randomUUID();
const id = docker([
  "run",
  "-d",
  "--rm",
  "--network",
  "none",
  "--name",
  name,
  "-e",
  "POSTGRES_HOST_AUTH_METHOD=trust",
  image,
  "postgres",
  "-c",
  "config_file=/etc/postgresql/postgresql.conf",
]);
const args = [
  "exec",
  "-i",
  id,
  "psql",
  "-X",
  "-qAt",
  "-U",
  "postgres",
  "-d",
  "postgres",
  "-v",
  "ON_ERROR_STOP=1",
];
const sql = (s) => docker(args, s);
const file = (f) => sql(readFileSync("supabase/" + f, "utf8"));
try {
  for (let i = 0; i < 60; i++) {
    try {
      if (
        sql("select to_regprocedure('auth.uid()')") &&
        docker(["exec", id, "pg_isready", "-h", "127.0.0.1"]).includes(
          "accepting",
        )
      )
        break;
    } catch {
      /* Starting the database. */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  file("migrations/20261214000100_sales.sql");
  file("seed.sql");
  const report = file("tests/proof.sql");
  console.log(report);
  assert(!report.includes("not ok") && report.match(/^ok /gm)?.length === 14);
  const role =
    "set role authenticated;set request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';";
  sql(
    role +
      "select public.proof_step('qualify','GT');select public.proof_step('interest','GT');",
  );
  const run = promisify(execFile);
  const results = await Promise.all(
    Array.from({ length: 6 }, () =>
      run("docker", [
        ...args,
        "-c",
        role + "select public.proof_step('draft','GT');",
      ]),
    ),
  );
  assert.equal(new Set(results.map((r) => r.stdout.trim())).size, 1);
  assert.equal(
    sql(
      role +
        "select count(*) from proof.proposals where company='GT' and status='draft' and monthly_brl=149;",
    ),
    "1",
  );
  console.log("PASS · six concurrent database clients, one saved draft");
} finally {
  docker(["stop", "-t", "3", id]);
}
