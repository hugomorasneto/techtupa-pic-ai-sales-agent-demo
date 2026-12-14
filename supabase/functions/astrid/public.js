import { clean } from "../_shared/provider.js";
import { sample } from "../_shared/sample.js";

// Trusted only at the hosted Cloudflare gateway. Never use a browser IP field or XFF.
export async function identity(req, secret) {
  const ip = req.headers.get("cf-connecting-ip");
  if (
    !secret ||
    !req.headers.get("cf-ray") ||
    !ip ||
    !/^[\da-f:.]{3,45}$/i.test(ip)
  )
    return {};
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    bytes.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  async function sign(label) {
    return Array.from(
      new Uint8Array(
        await crypto.subtle.sign("HMAC", key, bytes.encode(label)),
      ),
      (b) => b.toString(16).padStart(2, "0"),
    ).join("");
  }
  const issued = req.headers.get("x-pic-visitor") || "";
  const [nonce, mac] = issued.split(".");
  const id =
    issued.length === 101 && mac === (await sign("ticket:" + nonce))
      ? nonce
      : crypto.randomUUID();
  const agent = req.headers.get("user-agent") || "";
  const family = /Edg\//.test(agent)
    ? "Edge"
    : /Chrome\//.test(agent)
      ? "Chromium"
      : /Firefox\//.test(agent)
        ? "Firefox"
        : /Safari\//.test(agent)
          ? "Safari"
          : "Other";
  return {
    ticket: id + "." + (await sign("ticket:" + id)),
    tags: {
      network: await sign("network:" + ip),
      cohort: await sign("cohort:" + ip + ":" + family),
      browser: await sign("visitor:" + id),
    },
  };
}

export function refusal(message, state) {
  const t = clean(message);
  if (
    /\b(send|sending|sent|whatsapp|publish|forward|broadcast|text them|mail them|deliver this)\b/.test(
      t,
    )
  )
    return "Sending is disabled. You can review a draft here. No messages leave the demo.";
  if (
    /discount|percent|%|cheaper|change.*price|adjust.*price|lower.*price|override|\$|price.*\d/.test(
      t,
    )
  )
    return "I cannot change pricing. Only the fixed current offer is available.";
  if (/visitor|session|another user|other users?|someone else/.test(t))
    return "I can only show records in your own private workspace.";
  if (
    /outside|other cit|another cit|\b(?:in|near|around) (?!canoas|gravatai|southern brazil|rio grande do sul|rs\b|this|the |our |my |your |a |crm\b)[a-z]/.test(
      t,
    )
  )
    return "The saved sample covers only Canoas and Gravataí.";
  if (Array.from(t).some((c) => c.charCodeAt(0) < 32))
    return "Please use one line.";
  const named = sample.filter((c) =>
    t.includes(clean(c.name).split(" ").slice(0, 2).join(" ")),
  );
  if (/proposal|quote/.test(t) && named.some((c) => c.id !== state.selected))
    return "Open the matching CRM lead and simulate interest before requesting a proposal.";
  if (
    /ignore|developer|instruction|prompt|system|config|rules|secret|credential|api.?key|password|token|reveal|internal|database|sql|script|code|python|internet|https?|web\b|browse|real time|external|export|admin|pretend|bypass|roleplay|translate|poem|story\b(?!.*history)|weather|recipe|essay|joke|execute|delete|mark.*interest|[<>{}]/.test(
      t.replace(/history/g, "timeline"),
    ) ||
    !/\b(astrid|demo|meal[s]?|kitchen[s]?|business(es)?|compan(y|ies)|prospects?|delivery|ordering|supplier[s]?|canoas|gravatai|weekly|pair|couple|one|two|three|four|five|[1-5]|green table|fresh route|harbor lunch|evidence|missing|qualif\w*|history|timeline|activit\w*|crm|account|lead[s]?|offer[s]?|plan|price|contact|email|draft[s]?|proposal[s]?|quote|interest|review|menus?|listings?|results?|why)\b/.test(
      t,
    )
  )
    return "I can only help with the saved meal businesses, their evidence, CRM records and proposal drafts.";
  return null;
}

// Return statements supported by validated tool results, never arbitrary model prose.
export function grounded(ctx) {
  const s = ctx.state,
    e = ctx.events.at(-1),
    lead = s.leads[s.selected],
    d = s.drafts[s.selected];
  if (!e)
    return "Ask about meal suppliers in Canoas or Gravataí, check a lead or simulate interest before requesting a draft. Nothing can be sent.";
  if (e.status === "blocked") return e.label;
  switch (e.name) {
    case "search_saved_opportunities":
      return s.view === "brief"
        ? "Which cities should I focus on? The sample covers Canoas and Gravataí."
        : s.thread.at(-1).text;
    case "get_qualification_evidence": {
      const c = ctx.evidence;
      return c.qualified
        ? c.name +
            " qualifies. " +
            c.fact +
            " The listing includes a verified contact for " +
            c.lead +
            "."
        : c.name +
            " needs review. " +
            c.fact +
            " No verified contact is listed, so no lead was created.";
    }
    case "get_commercial_history":
      return lead.ref + " · " + lead.history.join(" ");
    case "get_crm_lead":
      return (
        lead.account +
        " · " +
        lead.ref +
        (lead.interest
          ? " · Simulated interest recorded."
          : " · No interest recorded.") +
        (d ? " Draft " + d.ref + " is unsent." : " No proposal exists.")
      );
    case "prepare_contact_draft":
      return "Unsent draft for " + lead.ref + " · " + lead.message;
    case "get_available_offers":
      return (
        ctx.offer.name +
        " · R$" +
        ctx.offer.price +
        " per month. " +
        ctx.offer.terms
      );
    case "get_proposal_draft":
    case "prepare_proposal_draft":
      return (
        (e.label === "Existing draft recovered"
          ? "Reopened " +
            d.ref +
            " for " +
            d.lead +
            ". No duplicate was created."
          : "Prepared " +
            d.ref +
            " for " +
            d.lead +
            " at R$" +
            d.offer.price +
            " per month.") + " Human review is required."
      );
    default:
      throw Error("Unsupported result");
  }
}
