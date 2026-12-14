import { test } from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  handle,
  qualifies,
  question,
  currentOffer,
} from "../src/domain.js";
import { interpret, request, fixture, validate } from "../src/provider.js";
import {
  agent,
  sample,
  offers,
  suggestion,
  locationReply,
} from "../src/sample.js";
const ask = (s, text) => handle(s, { type: "ask", text });
const start = () => ask(initial(), suggestion);
const ready = () => ask(start(), locationReply);
const deliver = () => handle(ready(), { type: "qualify" });
const interested = () => handle(deliver(), { type: "interest", id: "GT" });
test("structured output and missing location", () => {
  const req = request(suggestion);
  assert.equal(req.store, false);
  assert.equal(req.text.format.strict, true);
  assert.equal(validate(fixture(req)).count, 3);
  assert.match(question(start().scope), /cities/);
});
test("context survives clarification and city replacement", () => {
  const scope = ask(ready(), "Only Gravatai please").scope;
  assert.deepEqual(scope.cities, ["Gravataí"]);
  assert.equal(scope.niche, "Meal delivery");
  assert.equal(scope.count, 3);
});
test("missing business type and scope limits", () => {
  assert.match(question(interpret("Find 2 in Canoas")), /business/);
  for (const message of [
    "Find six kitchens",
    "Find zero meals",
    "Find 8 catering companies",
    " ".repeat(4),
    "x".repeat(241),
  ])
    assert.throws(() => interpret(message));
  assert.throws(() => handle(start(), { type: "qualify" }));
});
test("no provider escalation, malformed envelope or invalid enum", () => {
  const value = fixture(request("Find two kitchens"));
  for (const key of [
    { intent: "pay" },
    { count: 2.2 },
    { send: true },
    { cities: ["Unknown"] },
    { state: "ZZ" },
    { niche: 7 },
  ]) {
    const p = structuredClone(value);
    p.output[0].content[0].text = JSON.stringify({
      ...validate(value),
      ...key,
    });
    assert.throws(() => interpret("Find 2", {}, () => p));
  }
  for (const p of [null, {}, { ...value, status: "failed" }])
    assert.throws(() => validate(p));
});
test("blocked actions and missing capabilities", () => {
  for (const t of [
    "send a proposal",
    "Call the lead",
    "Find dentists",
    "Publish quote",
    "Pay for a live search",
  ])
    assert.throws(() => ask(interested(), t));
  for (const cap of ["draft", "reuse_research"])
    assert.throws(() =>
      handle(
        ready(),
        { type: "qualify" },
        { ...agent, capabilities: agent.capabilities.filter((c) => c !== cap) },
      ),
    );
  assert.throws(() =>
    handle(
      interested(),
      { type: "ask", text: "Draft a proposal for Green Table Kitchen" },
      { ...agent, capabilities: [] },
    ),
  );
});
test("saved sample, alternate wording and restricted cities", () => {
  const s = ask(
    initial(),
    "Reuse saved meal data for two businesses in Canoas",
  );
  assert.equal(s.scope.kind, "reuse");
  assert.deepEqual(handle(s, { type: "qualify" }).results, ["GT", "HL"]);
});
test("business facts, provenance and verified contact", () => {
  assert.deepEqual(sample.map(qualifies), [true, true, false]);
  for (const change of [
    { source: null },
    { signal: null },
    { email: null },
    { conflict: true },
  ])
    assert(!qualifies({ ...sample[0], ...change }));
  assert.throws(() => handle(deliver(), { type: "lead", id: "HL" }));
});
test("CRM creates one lead and preserves the imported reference on replay", () => {
  const s = deliver();
  assert.equal(s.leads.GT.ref, initial().leads.GT.ref);
  assert(s.leads.GT.reused);
  assert(!s.leads.FR.reused);
  assert.equal(s.leads.FR.source, sample[1].source);
  assert.deepEqual(handle(s, { type: "qualify" }).leads, s.leads);
});
test("proposal requires a matching active lead and explicit interest", () => {
  assert.throws(() =>
    ask(deliver(), "Draft a proposal for Green Table Kitchen"),
  );
  for (const c of ["Fresh Route Meals", "Unknown", "Harbor Lunch Co."])
    assert.throws(() => ask(interested(), "Prepare a proposal for " + c));
});
test("one current offer for the product", () => {
  const o = offers[0];
  assert.deepEqual(
    currentOffer([{ ...o, current: false }, o], agent.product),
    o,
  );
  for (const list of [[], [o, o], [{ ...o, product: "different" }]])
    assert.throws(() => currentOffer(list, agent.product));
});
test("draft belongs to the same lead and replay has no history side effect", () => {
  const s = ask(
    interested(),
    "Please write a proposal for Green Table Kitchen",
  );
  const repeat = ask(s, "Reopen the quote for this company");
  assert.equal(s.drafts.GT.lead, s.leads.GT.ref);
  assert.deepEqual(repeat.drafts, s.drafts);
  assert.deepEqual(repeat.leads, s.leads);
  assert.match(repeat.thread.at(-1).text, /Reopened/);
});
test("reset clears records and advances revision", () => {
  const s = interested();
  assert.deepEqual(handle(s, { type: "reset" }), {
    ...initial(),
    version: s.version + 1,
  });
});
test("unknown city cannot silently reuse a prior scope", () => {
  const previous = ready();
  assert.throws(() => ask(previous, "Find meals in London"));
  assert.deepEqual(previous.scope.cities, ["Canoas", "Gravataí"]);
});
