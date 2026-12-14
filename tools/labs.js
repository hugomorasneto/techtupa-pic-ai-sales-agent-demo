// Disposable local stack only. No CLI profile, Cloud URL or remote database input.
import { execFileSync, spawn } from "node:child_process";
import { randomUUID, randomBytes, createHmac } from "node:crypto";
import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { preview } from "./http.js";
const name = "astrid-" + randomUUID().slice(0, 12);
const db = name + "-pg",
  rest = name + "-rest";
const secret = randomBytes(36).toString("hex");
const pass = randomBytes(26).toString("hex");
const docker = (args, input) =>
  execFileSync("docker", args, {
    input,
    stdio: "pipe",
    encoding: "utf8",
    env: {
      ...process.env,
      PGRST_JWT_SECRET: secret,
      PGRST_DB_URI:
        "postgres://authenticator:" + pass + "@" + db + ":5432/postgres",
    },
  }).trim();
const sql = (input) =>
  docker(
    [
      "exec",
      "-i",
      db,
      "psql",
      "-XqAt",
      "-v",
      "ON_ERROR_STOP=1",
      "-U",
      "postgres",
    ],
    input,
  );
const encode = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
const data =
  encode({ alg: "HS256", typ: "JWT" }) +
  "." +
  encode({ role: "service_role", exp: Math.floor(Date.now() / 1000) + 21600 });
const jwt =
  data + "." + createHmac("sha256", secret).update(data).digest("base64url");
const supervised = process.argv.includes("--supervised");
let key = "",
  child,
  stopping = false;
if (supervised) {
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) key += chunk;
  if (!/^sk-[\w-]{24,}$/.test(key))
    throw Error("Missing supervised credential");
}
mkdirSync("work/v2", { recursive: true });
const marker = "work/labs-control";
const mode = () =>
  existsSync(marker) ? readFileSync(marker, "utf8").trim() : "guided";
const launch = (purpose) => {
  const env = {
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    USERPROFILE: process.env.USERPROFILE,
    HOME: process.env.HOME,
    TEMP: process.env.TEMP,
    PIC_LOCAL: "1",
    PIC_ORIGIN: "http://127.0.0.1:4188",
    PIC_PURPOSE: purpose,
    PIC_AGENTS_OPENAI_API_KEY: purpose === "guided" ? "" : key,
    SUPABASE_URL: "http://127.0.0.1:4790",
    SUPABASE_SERVICE_ROLE_KEY: jwt,
  };
  child = spawn(
    "node_modules/deno/deno" + (process.platform === "win32" ? ".exe" : ""),
    [
      "run",
      "--allow-env",
      "--allow-net=127.0.0.1:4790,127.0.0.1:4191,api.openai.com:443",
      "supabase/functions/astrid/index.js",
    ],
    { env, stdio: ["ignore", "inherit", "inherit"], windowsHide: true },
  );
};
function close() {
  if (stopping) return;
  stopping = true;
  child?.kill();
  preview.close();
  for (const c of [rest, db]) {
    try {
      docker(["stop", "-t", "2", c]);
    } catch {
      /* never started */
    }
  }
  try {
    docker(["rm", rest]);
  } catch {
    /* stopped */
  }
  try {
    docker(["network", "rm", name]);
  } catch {
    /* never started */
  }
}
process.on("SIGINT", close);
process.on("SIGTERM", close);
try {
  docker(["network", "create", name]);
  docker([
    "run",
    "--rm",
    "-d",
    "--network",
    name,
    "--name",
    db,
    "-e",
    "POSTGRES_HOST_AUTH_METHOD=trust",
    "public.ecr.aws/supabase/postgres:17.11.0.006",
    "postgres",
    "-c",
    "config_file=/etc/postgresql/postgresql.conf",
    "-c",
    "listen_addresses=*",
  ]);
  for (let i = 0; i < 60; i++) {
    try {
      if (
        sql("select to_regprocedure('auth.uid()')") &&
        docker(["exec", db, "pg_isready", "-h", "127.0.0.1"]).includes(
          "accepting",
        )
      )
        break;
    } catch {
      /* initializing */
    }
    await wait(1000);
  }
  docker(
    [
      "exec",
      "-i",
      db,
      "psql",
      "-XqAt",
      "-v",
      "ON_ERROR_STOP=1",
      "-U",
      "supabase_admin",
      "-d",
      "postgres",
    ],
    "alter role authenticator password '" + pass + "';",
  );
  sql(readFileSync("supabase/migrations/20261214060248_astrid.sql", "utf8"));
  sql(
    readFileSync(
      "supabase/migrations/20261214072355_astrid_public.sql",
      "utf8",
    ),
  );
  docker([
    "run",
    "-d",
    "--network",
    name,
    "--name",
    rest,
    "-p",
    "127.0.0.1:4790:3000",
    "-e",
    "PGRST_DB_URI",
    "-e",
    "PGRST_DB_SCHEMAS=public",
    "-e",
    "PGRST_JWT_SECRET",
    "-e",
    "PGRST_LOG_LEVEL=warn",
    "postgrest/postgrest:v14.12",
  ]);
  await wait(4000);
  const ping = await fetch("http://127.0.0.1:4790/rpc/pic_astrid", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + jwt,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ op: "start", v: "0".repeat(64), p: {} }),
  });
  if (!ping.ok)
    throw Error("Local REST " + ping.status + " " + (await ping.json()).code);
  console.log("Local SQL and REST ready", db);
  if (supervised) sql("update pic_agents.limits set enabled=true");
  let purpose = "guided";
  launch(purpose);
  preview.listen(4188, "127.0.0.1");
  console.log("http://127.0.0.1:4188/pic-agents/");
  const deadline = Date.now() + (supervised ? 3600000 : 21600000);
  while (!stopping && Date.now() < deadline) {
    await wait(600);
    const next = mode();
    if (next === "stop" || child.exitCode !== null) break;
    if (next === "report") {
      writeFileSync(
        "work/usage.json",
        sql(
          "select coalesce(json_agg(row_to_json(q)),'[]') from (select purpose,amount,status,usage,events from pic_agents.runs order by created_at) q",
        ),
      );
    }
    if (
      ["guided", "test", "record", "reload"].includes(next) &&
      next !== purpose &&
      (supervised || next === "reload")
    ) {
      child.kill();
      await wait(350);
      if (next !== "reload") purpose = next;
      launch(purpose);
      if (next === "reload") writeFileSync(marker, purpose);
      console.log("Edge mode", purpose);
    }
  }
} catch (e) {
  console.error("Local stack stopped", e.cause?.code || e.name);
  process.exitCode = 1;
} finally {
  close();
}
