import { identity, refusal } from "./public.js";
import { handle, initial } from "../_shared/domain.js";
import { respond, cost, modelId } from "./agent.js";

const digest = async (token) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
    ),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
const errors = {
  cooldown: "Please wait three seconds before asking again.",
  expired: "Your session expired. Reload to start a new workspace.",
  stale:
    "Another tab changed this workspace. Review the latest record and try again.",
  limit:
    "Live AI is temporarily unavailable because the demo usage limit has been reached. Continue in guided mode.",
  disabled: "Live AI is unavailable. Continue in guided mode.",
  rate: "Too many visitors. Please try again later.",
};
export function createHandler(config, transport = fetch) {
  const { origin, endpoint, service, key, model = modelId, purpose } = config;
  const publicMode = purpose === "public";
  return async (req) => {
    const start = performance.now();
    const headers = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers":
        "content-type,x-pic-session,x-pic-visitor",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Cache-Control": "no-store",
      Vary: "Origin",
    };
    const send = (data, status = 200) =>
      Response.json(data, { headers, status });
    if (!origin || req.headers.get("Origin") !== origin)
      return new Response(null, { status: 403 });
    // A trusted review proxy must supply this ephemeral capability. Never embed it in a browser build.
    if (
      config.restricted &&
      (!config.gate ||
        !req.headers.has("x-pic-review") ||
        (await digest(req.headers.get("x-pic-review"))) !== config.gate)
    )
      return new Response(null, { status: 403 });
    if (req.method === "OPTIONS") return new Response(null, { headers });
    if (
      req.method !== "POST" ||
      req.headers.get("content-type") !== "application/json"
    )
      return send({ error: "Use JSON." }, 400);
    try {
      const size = Number(req.headers.get("content-length"));
      if (!size || size > 2048)
        return send({ error: "Use a short request." }, 400);
      const data = await req.json();
      const token = req.headers.get("x-pic-session");
      if (!token && data.action) return send({ error: errors.expired }, 401);
      const session = token ?? crypto.randomUUID() + crypto.randomUUID();
      if (!/^[a-f0-9-]{72}$/.test(session))
        return send({ error: errors.expired }, 401);
      const v = await digest(session);
      const { ticket, tags } = publicMode
        ? await identity(req, config.salt)
        : {};
      const deadline = AbortSignal.timeout(35000);
      async function rpc(op, p = {}) {
        const res = await transport(endpoint, {
          method: "POST",
          headers: {
            apikey: service,
            Authorization: "Bearer " + service,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            op:
              publicMode && ["read", "start", "reserve", "settle"].includes(op)
                ? "public_" + op
                : op,
            v,
            p: { ...tags, ...p },
          }),
          redirect: "error",
          signal: AbortSignal.timeout(7000),
        });
        const result = await res.json();
        if (!res.ok)
          throw Error(
            Object.hasOwn(errors, result.message) ? result.message : "storage",
          );
        return result;
      }
      const snap = await rpc(token ? "read" : "start");
      const enabled = Boolean(
        key &&
        (publicMode
          ? tags && snap.available
          : ["test", "record"].includes(purpose)),
      );
      const state = snap.state ?? initial();
      const { action, id, revision } = data;
      if (!action || (id === snap.last && id))
        return send({ session, ticket, state, enabled });
      if (revision !== snap.revision) throw Error("stale");
      if (
        !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id) ||
        ![
          "ask",
          "qualify",
          "lead",
          "interest",
          "draft",
          "results",
          "reset",
        ].includes(action.type)
      )
        return send({ error: "Invalid command." }, 400);
      if (
        action.type === "ask" &&
        (typeof action.text !== "string" ||
          !action.text.trim() ||
          action.text.length > 240 ||
          /(@|https?:|sk-|\d{7})/i.test(action.text))
      )
        return send(
          { error: "Use a short fictional request without contact details." },
          400,
        );
      if (
        ["lead", "interest", "draft"].includes(action.type) &&
        !["GT", "FR"].includes(action.id)
      )
        return send({ error: "Choose a qualified lead." }, 400);
      const ctx = {
        state,
        publicMode,
        signal: deadline,
        offers: snap.offers ?? [],
        events: [],
        usage: { input: 0, output: 0 },
      };
      const live = action.type === "ask" && data.live === true;
      let next;
      if (publicMode && action.type === "ask") {
        const denial = refusal(action.text, state);
        if (denial) return send({ error: denial, blocked: true }, 422);
      }
      if (
        publicMode &&
        action.type === "interest" &&
        (state.selected !== action.id || state.view !== "lead")
      )
        return send({ error: "Open the matching lead first." }, 400);
      if (live) {
        if (!enabled) throw Error("disabled");
        const reservation = await rpc("reserve", { id, revision, purpose });
        // A concurrent duplicate can finish after the read and before the reservation.
        if (reservation.last === id)
          return send({ session, state: reservation.state, enabled });
        if (Object.keys(reservation).length !== 0) throw Error("disabled");
        try {
          next = await respond(ctx, action.text, key, model, transport);
        } catch {
          return send(
            {
              error:
                "Live AI could not complete this request. Continue in guided mode.",
            },
            503,
          );
        } finally {
          await rpc("settle", {
            id,
            ms: Math.round(performance.now() - start),
            cost: ctx.uncertain ? null : cost(ctx.usage),
            usage: { ...ctx.usage, model: ctx.model },
            events: ctx.events,
          });
        }
      } else {
        try {
          next = handle(state, action, undefined, ctx.offers);
        } catch (e) {
          return send({ error: e.message }, 400);
        }
        const label = {
          ask: "Guided request interpreted",
          qualify: "Saved opportunities checked",
          lead: "CRM lead retrieved",
          results: "Results reopened",
          draft: "Existing draft recovered",
          interest: "Simulated interest recorded",
          reset: "Workspace reset",
        }[action.type];
        ctx.events.push({ label, status: "validated" });
      }
      const run = {
        id: id.slice(0, 8),
        mode: live ? "LIVE_AI" : action.type === "ask" ? "GUIDED_DEMO" : "CRM",
        events: ctx.events,
        ms: Math.round(performance.now() - start),
      };
      if (live)
        Object.assign(run, {
          usage: ctx.usage,
          model: ctx.model,
          cost: cost(ctx.usage),
        });
      next.activity = [...(next.activity ?? []), run].slice(-12);
      const result = await rpc(action.type === "reset" ? "reset" : "save", {
        id,
        revision,
        state: next,
      });
      return send({ session, ticket, state: result.state, enabled });
    } catch (e) {
      const name = e.message;
      return send(
        {
          error: Object.hasOwn(errors, name)
            ? errors[name]
            : "The workspace is unavailable. Reload to check the saved record.",
        },
        name === "cooldown"
          ? 429
          : name === "expired"
            ? 401
            : name === "stale"
              ? 409
              : 503,
      );
    }
  };
}
if (import.meta.main) {
  const env = (k) => Deno.env.get(k);
  const local = env("PIC_LOCAL") === "1";
  const hosted =
    !local &&
    env("PIC_ASTRID_PUBLIC_ORIGIN") === "https://hugomorasneto.github.io";
  const handler = createHandler({
    restricted: !local && !hosted,
    salt: hosted ? env("PIC_ASTRID_NETWORK_SECRET") : undefined,
    gate: env("PIC_REVIEW_SHA256"),
    origin: hosted ? env("PIC_ASTRID_PUBLIC_ORIGIN") : env("PIC_ORIGIN"),
    endpoint:
      env("SUPABASE_URL") + (local ? "" : "/rest/v1") + "/rpc/pic_astrid",
    service: env("SUPABASE_SERVICE_ROLE_KEY"),
    key: hosted
      ? env("PIC_ASTRID_PUBLIC_OPENAI_API_KEY")
      : local
        ? env("PIC_AGENTS_OPENAI_API_KEY")
        : undefined,
    model: hosted ? modelId + "-2026-03-17" : env("PIC_MODEL") || modelId,
    purpose: hosted ? "public" : local ? env("PIC_PURPOSE") : undefined,
  });
  if (local) Deno.serve({ hostname: "127.0.0.1", port: 4191 }, handler);
  else Deno.serve(handler);
}
