import { handler } from "./index.js";
const post = (obj) =>
  handler(
    new Request("http://localhost/interpret", {
      method: "POST",
      body: JSON.stringify(obj),
    }),
  );
Deno.test("Edge fixture preserves the request", async () => {
  const r = await post({ previous: "Find two kitchens", message: "Canoas" });
  const p = await r.json();
  if (!p.simulated || p.scope.count !== 2 || p.scope.cities[0] !== "Canoas")
    throw Error("scope");
});
Deno.test("No escalation or sending", async () => {
  for (const data of [
    { message: "Send an email" },
    { message: "Find meals", capabilities: ["send"] },
  ]) {
    if ((await post(data)).status !== 400) throw Error("accepted");
  }
  if ((await handler(new Request("http://localhost/"))).status !== 405)
    throw Error("method");
});
