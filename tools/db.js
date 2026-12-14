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
  file("migrations/20261214060248_astrid.sql");
  const v2 = file("tests/astrid.sql");
  console.log(v2);
  assert(!v2.includes("not ok") && v2.match(/^ok /gm)?.length === 17);
  file("migrations/20261214072355_astrid_public.sql");
  const gate = file("tests/public.sql");
  console.log(gate);
  assert(!gate.includes("not ok") && gate.match(/^ok /gm)?.length === 24);
  const service = "set role service_role;";
  sql(
    "update pic_agents.limits set enabled=true,total=75000;" +
      service +
      "select public.pic_astrid('start',repeat(i::text,64),'{}') from generate_series(1,6)i;",
  );
  const race = await Promise.allSettled(
    Array.from({ length: 6 }, (_, i) =>
      promisify(execFile)("docker", [
        ...args,
        "-c",
        service +
          "select public.pic_astrid('reserve',repeat('" +
          (i + 1) +
          "',64),jsonb_build_object('id',gen_random_uuid(),'revision',0,'purpose','test'));",
      ]),
    ),
  );
  if (!race.some((x) => x.status === "fulfilled"))
    console.error(race[0].reason.stderr);
  assert.equal(race.filter((x) => x.status === "fulfilled").length, 1);
  assert(
    race
      .filter((x) => x.status === "rejected")
      .every((x) => x.reason.stderr.includes("limit")),
  );
  assert.equal(sql("select sum(amount) from pic_agents.runs"), "75000");
  console.log("PASS · one reservation across six visitors at the global cap");
  sql(
    service +
      "select public.pic_astrid('reset',visitor,jsonb_build_object('id',gen_random_uuid(),'revision',0,'state',jsonb_build_object('version',1))) from pic_agents.runs;",
  );
  assert.equal(sql("select sum(amount) from pic_agents.runs"), "75000");
  sql(
    service +
      "select public.pic_astrid('settle',visitor,jsonb_build_object('id',id,'cost',null)) from pic_agents.runs;",
  );
  assert.equal(
    sql("select sum(amount) from pic_agents.runs where status='uncertain'"),
    "75000",
  );
  console.log(
    "PASS · reset preserves reservations and unknown cost stays charged",
  );
  sql(
    "update pic_agents.public_policy set audience='public',daily=75000;update pic_agents.sessions set browser_id=visitor;",
  );
  const attempts = await Promise.allSettled(
    Array.from({ length: 6 }, (_, i) =>
      promisify(execFile)("docker", [
        ...args,
        "-c",
        service +
          "select public.pic_astrid('public_reserve',visitor,jsonb_build_object('id',gen_random_uuid(),'revision',revision,'network',visitor,'cohort',visitor)) from pic_agents.sessions where visitor=repeat('" +
          (i + 1) +
          "',64);",
      ]),
    ),
  );
  assert.equal(attempts.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(sql("select sum(amount) from pic_agents.public_runs"), "75000");
  console.log("PASS · public budget admits one of six concurrent reservations");
  file("legacy/20261214000100_sales.sql");
  file("legacy/seed.sql");
  const report = file("legacy/proof.sql");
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
