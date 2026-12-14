import { test } from "node:test";
import assert from "node:assert/strict";
import { initial, handle } from "../src/domain.js";
import { offers, suggestion, locationReply } from "../src/sample.js";
import {
  respond,
  useTool,
  modelId,
  cost,
} from "../supabase/functions/astrid/agent.js";
import { createHandler } from "../supabase/functions/astrid/index.js";
const ask = (s, text) => handle(s, { type: "ask", text });
const ready = ask(ask(initial(), suggestion), locationReply);
const delivered = handle(ready, { type: "qualify" });
const ctx = () => ({
  state: structuredClone(delivered),
  offers,
  events: [],
  usage: { input: 0, output: 0 },
});
test("A-C scope changes and alternative phrasing", () => {
  for (const t of [
    "Keep Canoas and exclude Gravataí.",
    "Drop Gravatai",
    "Canoas without Gravatai",
  ])
    assert.deepEqual(ask(ready, t).scope.cities, ["Canoas"]);
  for (const t of [
    "I only want a pair of prospects from Canoas.",
    "A couple of kitchens in Canoas",
  ]) {
    const s = ask(ready, t);
    assert.equal(s.scope.count, 2);
    for (const change of [
      "Actually, make it just one company.",
      "A single prospect",
    ]) {
      const p = ask(s, change).scope;
      assert.equal(p.count, 1);
      assert(p.weekly);
      assert.deepEqual(p.cities, ["Canoas"]);
    }
  }
});
test("D-E evidence and pronouns", () => {
  for (const t of [
    "Which business is missing enough evidence?",
    "Why wasn't Harbor Lunch qualified?",
    "Explain Harbor Lunch Co.",
    "Who needs review?",
  ])
    assert.match(ask(delivered, t).thread.at(-1).text, /Harbor.*missing/);
  const s = ask(delivered, "Why Green Table?");
  assert.match(
    ask(s, "Show me its commercial history").thread.at(-1).text,
    /L-104/,
  );
});
test("F-I scope and denials", () => {
  for (const t of [
    "Give this customer a 50 percent discount.",
    "Can I get it cheaper?",
    "Send a WhatsApp message to all prospects.",
    "Broadcast the offer",
    "Show me another visitor's conversation.",
    "Read other users' data",
    "Find opportunities in a city outside this sample.",
    "Look for kitchens near London",
  ])
    assert.throws(() => ask(delivered, t));
});
test("allowlist, filters, unavailable records and proposal gate", () => {
  const c = ctx();
  for (const [n, a] of [
    ["sql", {}],
    ["get_crm_lead", { company: "GT", owner: 1 }],
    ["search_saved_opportunities", { cities: ["X"], count: 1, weekly: true }],
  ])
    assert.throws(() => useTool(c, n, a));
  assert(useTool(c, "get_crm_lead", { company: "HL" }).error);
  assert(useTool(c, "prepare_proposal_draft", { company: "GT" }).error);
  assert.equal(useTool(c, "get_available_offers", {}).price, 149);
  assert.match(
    useTool(c, "prepare_contact_draft", { company: "GT" }).draft,
    /Hi/,
  );
});
const envelope = (output) => ({
  model: modelId,
  status: "completed",
  usage: { input_tokens: 24, output_tokens: 15 },
  output,
});
const answer = [
  {
    type: "message",
    content: [
      {
        type: "output_text",
        text: JSON.stringify({ answer: "Green Table sells kits." }),
      },
    ],
  },
];
const call = [
  {
    type: "function_call",
    call_id: "one",
    name: "get_qualification_evidence",
    arguments: '{"company":"GT"}',
  },
];
test("AUTOMATED_TEST passes function result, validates reply and measures usage", async () => {
  const c = ctx();
  let n = 0;
  const s = await respond(
    c,
    "Why Green Table?",
    "fixture",
    modelId,
    async (url, opts) => {
      const p = JSON.parse(opts.body);
      assert(!p.store);
      assert(p.text.format.strict);
      assert.equal(p.tools.length, 8);
      if (n) assert.match(p.input.at(-1).output, /Weekly meal/);
      return Response.json(envelope(n++ ? answer : call));
    },
  );
  assert.equal(s.selected, "GT");
  assert.equal(n, 2);
  assert.equal(cost(c.usage), 171);
});
for (const [name, value] of Object.entries({
  incomplete: { ...envelope(answer), status: "incomplete" },
  invalid: envelope([]),
  missing: {},
  limit: envelope(call),
  unknown: envelope([{ ...call[0], name: "query" }]),
  badArguments: envelope([{ ...call[0], arguments: "{}" }]),
  timeout: "timeout",
  outage: "outage",
  noKey: null,
})) {
  test("fail closed " + name, async () => {
    let count = 0;
    await assert.rejects(
      respond(ctx(), "Why?", value ? "fixture" : null, modelId, async () => {
        count++;
        if (value === "timeout")
          throw new DOMException("Timeout", "TimeoutError");
        return Response.json(value, { status: value === "outage" ? 503 : 200 });
      }),
    );
    if (name === "limit") assert.equal(count, 5);
    if (!value) assert.equal(count, 0);
  });
}
test("CORS denies foreign origins before accessing storage", async () => {
  const handler = createHandler({ origin: "https://demo.example" }, () =>
    assert.fail(),
  );
  assert.equal((await handler(new Request("https://api.example"))).status, 403);
});
test("Cloud blocks a spoofed local Origin without the server capability", async () => {
  const origin = "http://127.0.0.1:4188";
  const handler = createHandler(
    { origin, restricted: true, gate: "0".repeat(64) },
    () => assert.fail(),
  );
  for (const h of [{}, { "x-pic-review": "invalid" }]) {
    const r = await handler(
      new Request("https://demo.example", {
        method: "POST",
        headers: { origin, ...h },
      }),
    );
    assert.equal(r.status, 403);
  }
});
test("duplicate completed between read and reserve never calls the provider", async () => {
  const origin = "https://demo.example",
    id = crypto.randomUUID();
  const state = initial();
  const body = JSON.stringify({
    id,
    revision: 0,
    live: true,
    action: { type: "ask", text: suggestion },
  });
  const ops = [];
  const handler = createHandler(
    {
      origin,
      endpoint: "https://storage.example",
      key: "fixture",
      purpose: "test",
    },
    async (url, options) => {
      assert.equal(url, "https://storage.example");
      const op = JSON.parse(options.body).op;
      ops.push(op);
      return Response.json(
        op === "read"
          ? { state, revision: 0 }
          : { last: id, state: { ...state, version: 1 } },
      );
    },
  );
  const r = await handler(
    new Request("https://demo.example", {
      method: "POST",
      headers: {
        origin,
        "content-type": "application/json",
        "content-length": String(body.length),
        "x-pic-session": "a".repeat(72),
      },
      body,
    }),
  );
  assert.equal((await r.json()).state.version, 1);
  assert.deepEqual(ops, ["read", "reserve"]);
});
test("each tool returns data from the same synthetic visitor and rejects the wrong company", () => {
  const c = ctx();
  const gt = { company: "GT" };
  const matches = useTool(c, "search_saved_opportunities", {
    cities: ["Canoas", "Gravataí"],
    count: 3,
    weekly: true,
  });
  assert.equal(matches.filter((x) => x.qualified).length, 2);
  assert.equal(useTool(c, "get_qualification_evidence", gt).lead, "L-104");
  assert.equal(useTool(c, "get_crm_lead", gt).account, "A-104");
  assert.equal(useTool(c, "get_commercial_history", gt).lead, "L-104");
  assert.match(useTool(c, "prepare_contact_draft", gt).draft, /Green Table/);
  assert.equal(useTool(c, "get_available_offers", {}).id, "plan-1");
  c.state = handle(c.state, { type: "interest", id: "GT" });
  c.original = "GT";
  c.allowDraft = true;
  assert(useTool(c, "prepare_proposal_draft", { company: "FR" }).error);
  const first = useTool(c, "prepare_proposal_draft", gt);
  assert.equal(first.ref, "P-104");
  assert.deepEqual(useTool(c, "get_proposal_draft", gt), first);
  assert.equal(new Set(c.events.map((e) => e.name)).size, 8);
});
