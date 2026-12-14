import { interpret } from "../../../src/provider.js";
export async function handler(req) {
  if (req.method !== "POST") return new Response(null, { status: 405 });
  try {
    const data = await req.json();
    if (
      typeof data.message !== "string" ||
      Object.keys(data).some((k) => !["message", "previous"].includes(k))
    )
      throw Error();
    // Re-derive prior scope from the previous request. Never trust a supplied capability.
    const before = data.previous === undefined ? {} : interpret(data.previous);
    return Response.json({
      scope: interpret(data.message, before),
      simulated: true,
    });
  } catch {
    return Response.json(
      { error: "Invalid or unsupported request." },
      { status: 400 },
    );
  }
}
if (import.meta.main) Deno.serve(handler);
