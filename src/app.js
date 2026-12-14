import { hosted, storage, useGuided } from "./connection.js";
import icons from "./icons.js";
import { sample } from "./sample.js";
import { qualifies, question } from "./domain.js";
import { transaction } from "./store.js";
const $ = (id) => document.getElementById(id);
const esc = (t) =>
  String(t)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const icon = (k) => icons[k];
const button = (type, text, id = "", cls = "primary") =>
  `<button data-action="${type}" data-id="${id}" class="${cls}">${text}</button>`;
const bar = (tag, title, symbol) =>
  `<div class="bar"><div><div class="eyebrow">${tag}</div><h2>${title}</h2></div>${icon(symbol)}</div>`;
const chip = (t, warn = false) =>
  `<span class="chip ${warn ? "warn" : ""}">${icon(warn ? "triangle-alert" : "circle-check")}${t}</span>`;
const scope = (p) =>
  `Up to ${p.count} · ${p.niche || "Choose a business type"} · ${p.cities?.join(" & ") || "Location needed"}${p.state ? ", RS" : ""}`;
const back = () =>
  button("results", icon("arrow-left") + "All results", "", "back");
let state,
  busy = false;
function brief(s) {
  const p = s.scope;
  if (!p.count)
    return (
      bar("Your task", "From prospect to proposal", "clipboard-list") +
      `<p>Find a meal supplier that takes advance orders and prepare an offer for its team.</p>
 <ol class="steps">${[
   [
     "search",
     "Define the search",
     "Start with the example in the conversation.",
   ],
   [
     "list-filter",
     "Qualify the businesses",
     "Check menu evidence from a saved sample.",
   ],
   [
     "users",
     "Review a CRM lead",
     "Inspect the first email and simulate interest.",
   ],
   [
     "file-text",
     "Prepare a proposal",
     "Ask Astrid for a draft and check the terms.",
   ],
 ]
   .map(
     ([i, h, t]) =>
       `<li><i>${icon(i)}</i><div><strong>${h}</strong><p>${t}</p></div></li>`,
   )
   .join("")}</ol>
 <div class="note">${icon("shield-check")}Drafts only. You control every next step.</div>`
    );
  return (
    bar("Search brief", "Review the scope", "search") +
    `<dl>${[
      ["Business type", p.niche],
      ["Requested limit", "Up to " + p.count],
      ["Cities", p.cities?.join(" and ")],
      ["State", p.state ? "Rio Grande do Sul · RS" : null],
      ["Available source", "Saved sample · 3 companies"],
    ]
      .map(
        ([a, b]) =>
          `<div><dt>${a}</dt><dd>${b || '<span class="amber">Awaiting reply</span>'}</dd></div>`,
      )
      .join("")}</dl>
 ${question(p) ? `<p class="note">${icon("messages-square")}Reply in the conversation to complete the scope.</p>` : `<p>Only matching companies in the sample will be checked. You can still change the cities or limit in chat.</p>${button("qualify", "Qualify saved sample " + icon("arrow-right"))}`}
 ${s.results.length ? back() : ""}`
  );
}
function results(s) {
  const list = sample.filter((c) => s.results.includes(c.id));
  const n = list.filter(qualifies).length;
  return (
    bar(
      "Lead qualification",
      n + " qualified · " + (list.length - n) + " for review",
      "list-filter",
    ) +
    `<p>${scope(s.applied)}</p>` +
    list
      .map(
        (
          c,
        ) => `<article><div class="row"><h3>${c.name}</h3>${qualifies(c) ? chip("Qualified") : chip("Needs review", true)}</div>
 <div class="meta">${c.city} · ${c.category}</div><p>${c.fact}</p>
 <div class="row">${qualifies(c) ? `<span class="meta">${icon("mail")}Email verified · ${s.leads[c.id].ref}</span>${button("lead", "Open CRM " + icon("arrow-right"), c.id, c.id === "GT" ? "primary" : "outline")}` : '<span class="amber">Check the offer and contact manually. No email listed.</span>'}</div></article>`,
      )
      .join("")
  );
}
function lead(s, c, l) {
  const d = s.drafts[c.id];
  return (
    back() +
    bar("Built-in CRM · " + l.ref, c.name, "users") +
    `<div class="row"><span class="meta">Account ${l.account} · ${c.city}</span>${chip(d ? "Draft ready" : l.interest ? "Interested" : l.reused ? "Lead reused" : "New lead")}</div>
 <p class="evidence">${icon("mail")}${l.contact} · Verified in sample</p>
 <p>${l.fact} <span class="meta">${l.source}</span></p>
 <div class="paper"><strong>First email · Unsent draft</strong><p>${l.message}</p></div>
 <h3 class="history">${icon("history")}Activity history</h3><ol class="log">${l.history.map((t) => "<li>" + t + "</li>").join("")}</ol>` +
    (d
      ? button("draft", "Review draft " + d.ref, c.id)
      : l.interest
        ? button(
            "focus",
            "Ask Astrid for a proposal " + icon("messages-square"),
            c.id,
          )
        : button(
            "interest",
            "Simulate interest in a proposal " + icon("arrow-right"),
            c.id,
          ))
  );
}
function draft(s, c, l) {
  const d = s.drafts[c.id],
    o = d.offer;
  return (
    button("lead", icon("arrow-left") + "CRM lead " + l.ref, c.id, "back") +
    bar("Commercial proposal · " + d.ref, c.name, "file-text") +
    `<div class="row">${chip("Draft · Human review", true)}<span class="meta">Account ${l.account} · ${d.lead}</span></div>
 <div class="paper offer"><div class="eyebrow">Online ordering platform</div><h3>${o.name}</h3><p>${o.scope}</p>
 <div class="price">${new Intl.NumberFormat("en-US", { style: "currency", currency: "BRL" }).format(o.price)} <span>per month</span></div><p>${o.terms}</p></div>
 <p class="note">${icon("shield-check")}Review scope and pricing. This draft cannot be sent or published here.</p>` +
    button(
      "focus",
      "Ask again to verify reuse " + icon("messages-square"),
      c.id,
      "outline",
    )
  );
}
function render(s) {
  state = s;
  const last = s.activity?.at(-1);
  const runs = s.activity?.slice(-3).reverse() ?? [];
  $("mode").textContent = s.enabled
    ? s.activity?.some((r) => r.mode === "LIVE_AI")
      ? "Live AI"
      : "OpenAI ready"
    : "Guided demo";
  $("notice").hidden = !hosted || s.enabled;
  $("notice").textContent =
    storage === "This browser"
      ? "Cloud unavailable. Guided demo is stored in this browser."
      : "Live AI is unavailable. Continue the full workflow in guided mode.";
  $("persistence").textContent = storage + " · No external messages";
  $("recent").textContent =
    last?.events.at(-1)?.label || (last ? "Request completed" : storage);
  $("events").innerHTML =
    runs
      .map(
        (r) =>
          "<div>" +
          esc(r.events.map((e) => e.label).join(" · ") || "Model reply") +
          "</div>",
      )
      .join("") || "Submit a request to see activity.";
  $("metrics").innerHTML = runs
    .map(
      (r) =>
        "<div>" +
        esc(
          [
            r.mode.replaceAll("_", " "),
            r.model,
            ...r.events.map((e) =>
              [e.name, e.status].filter(Boolean).join(" "),
            ),
            r.ms != null ? r.ms + " ms" : null,
            r.usage ? r.usage.input + " in / " + r.usage.output + " out" : null,
            storage,
          ]
            .filter(Boolean)
            .join(" · "),
        ) +
        "</div>",
    )
    .join("");
  $("thread").innerHTML =
    `<div class="line"><b>Astrid</b><p>I can qualify meal suppliers, check our CRM and draft a proposal for Feito Pra Semana. I can’t send messages.</p></div>` +
    s.thread
      .map(
        (m) =>
          `<div class="line ${m.by === "You" ? "mine" : ""}"><b>${m.by}</b><p>${esc(m.text)}</p></div>`,
      )
      .join("");
  $("thread").scrollTop = $("thread").scrollHeight;
  const c = sample.find((x) => x.id === s.selected);
  $("desk").innerHTML = ["draft", "lead"].includes(s.view)
    ? (s.view === "lead" ? lead : draft)(s, c, s.leads[c.id])
    : s.view === "results"
      ? results(s)
      : brief(s);
  $("message").value = s.suggestion;
  if (s.enabled && s.view === "draft")
    $("message").value = "Please prepare that proposal again.";
  if (s.enabled && s.view === "lead" && s.leads[s.selected].interest)
    $("message").value =
      "Prepare a proposal for this company using the current offer.";
  $("thread").scrollTop = $("thread").scrollHeight;
  $("label").textContent =
    s.view === "draft"
      ? "Verify draft recovery"
      : s.view === "lead" && s.leads[s.selected].interest
        ? "Request a proposal"
        : s.scope.count
          ? "Reply to Astrid"
          : "Start with this request";
  $("status").textContent = s.thread.at(-1)?.text || "Workspace ready.";
}
function error(e) {
  $("error").textContent = e;
  $("error").hidden = !e;
}
async function run(action) {
  if (busy || !state) return;
  const text = $("message").value;
  busy = true;
  $("submit").disabled = true;
  $("mode").textContent = "Working…";
  $("status").textContent = "Working on your request…";
  error("");
  $("fallback").hidden = true;
  try {
    const s = await transaction(state.version, action);
    render(s);
    if (
      (action.type === "ask" && s.view === "brief" && question(s.scope)) ||
      action.type === "interest" ||
      action.type === "reset"
    ) {
      $("message").focus();
      $("message").select();
    } else {
      $("desk").focus({ preventScroll: true });
      if (matchMedia("(max-width:800px)").matches) $("desk").scrollIntoView();
    }
  } catch (e) {
    if (e.message.startsWith("Another tab")) {
      render(await transaction());
      $("message").value = text;
    }
    $("mode").textContent = state.enabled ? "OpenAI ready" : "Guided demo";
    if (
      e.message.includes("guided mode") ||
      (hosted && state.enabled && e.message.includes("unavailable"))
    ) {
      useGuided();
      state.enabled = false;
      $("mode").textContent = "Guided demo";
      $("fallback").hidden = false;
    }
    error(e.message);
  } finally {
    busy = false;
    $("submit").disabled = false;
  }
}
$("ask").onsubmit = (e) => {
  e.preventDefault();
  run({ type: "ask", text: $("message").value });
};
$("message").onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $("ask").requestSubmit();
  }
};
$("desk").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.action === "focus")
    return run({ type: "ask", text: $("message").value });
  run({ type: b.dataset.action, id: b.dataset.id });
};
$("suggest").onclick = () => {
  if (state) {
    $("message").value = state.suggestion;
    $("message").focus();
    $("message").select();
    error("");
  }
};
$("reset").onclick = () => {
  $("confirm").returnValue = "";
  $("confirm").showModal();
};
$("confirm").onclose = () => {
  if ($("confirm").returnValue === "reset") run({ type: "reset" });
};
$("help").onclick = () => $("info").showModal();
$("avatar").innerHTML = icon("orbit");
$("submit").innerHTML = icon("arrow-up");
$("reset").insertAdjacentHTML("afterbegin", icon("rotate-ccw"));
$("help").insertAdjacentHTML("afterbegin", icon("circle-help"));
transaction()
  .then(render)
  .catch((e) => {
    error(e.message);
    if (hosted) {
      const link = document.createElement("a");
      link.href = "?guided=1";
      link.textContent = " Open a separate guided demo";
      $("error").append(link);
    }
  });

$("fallback").onclick = () => {
  useGuided();
  state.enabled = false;
  $("mode").textContent = "Guided demo";
  $("fallback").hidden = true;
  error("");
  render(state);
  $("message").focus();
};
$("message").oninput = () => error("");
