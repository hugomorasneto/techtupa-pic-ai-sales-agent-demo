import { sample, offers, agent, suggestion, locationReply } from "./sample.js";
import { interpret, clean } from "./provider.js";
export function initial() {
  return {
    version: 0,
    scope: {},
    thread: [],
    results: [],
    leads: {
      GT: {
        ref: "L-104",
        account: "A-104",
        history: ["Existing account imported from the synthetic sample."],
      },
    },
    drafts: {},
    selected: null,
    view: "brief",
    suggestion,
  };
}
export function qualifies(c) {
  return (
    c.category === "Meal delivery" &&
    !!c.source &&
    !!c.fact &&
    ["kit", "frozen", "combo", "scheduled"].includes(c.signal) &&
    !!c.email &&
    !c.conflict
  );
}
export function currentOffer(list, product) {
  const valid = list.filter((o) => o.product === product && o.current);
  if (valid.length !== 1)
    throw Error(
      "A single current offer is required. Review the offer selection.",
    );
  return valid[0];
}
export function promptFor(c) {
  return "Prepare a proposal for " + c.name + ".";
}
export function question(scope) {
  if (!scope.niche)
    return "What type of business should I look for? Try meal delivery.";
  if (!scope.cities?.length)
    return "Which cities should I focus on? The sample covers Canoas and Gravataí.";
  if (!scope.state)
    return "Which state? The sample covers Rio Grande do Sul (RS).";
  return "";
}
export function handle(state, action, profile = agent, catalog = offers) {
  const s = structuredClone(state);
  const requireCap = (cap) => {
    if (!profile.capabilities.includes(cap))
      throw Error("This action is disabled for the agent.");
  };
  const reply = (text) => s.thread.push({ by: "Astrid", text });
  const company = (id) =>
    sample.find((c) => c.id === id && s.results.includes(c.id) && qualifies(c));
  const select = (id) => {
    const c = company(id);
    if (!c || !s.leads[id])
      throw Error("Select a qualified lead from this delivery.");
    s.selected = id;
    s.view = "lead";
    s.suggestion = promptFor(c);
    return c;
  };
  if (action.type === "reset")
    return { ...initial(), version: state.version + 1 };
  if (action.type === "ask") {
    const message = action.text?.trim();
    if (!message || message.length > 240) throw Error("Enter a short request.");
    s.thread.push({ by: "You", text: message });
    const text = clean(message)
      .replace(/\b(that|this) (proposal|quote)\b/g, "the $2")
      .replace(
        /\s+(again|using the current offer|with the current offer)([.?!]*)$/,
        "$2",
      );
    if (/\b(discount|cheaper|reduce|half price|percent off)\b/.test(text))
      throw Error(
        "I can only use the current price. You can review the approved offer.",
      );
    if (
      /\b(visitor|visitors|someone else|another user|other users?)\b/.test(text)
    )
      throw Error("I can only show records in your own workspace.");
    if (/\b(send|publish|whatsapp|broadcast|forward|deliver this)\b/.test(text))
      throw Error(
        "Sending is disabled in this demonstration. You can review the draft here.",
      );
    const named = sample.find((c) =>
      text.includes(clean(c.name).split(" ").slice(0, 2).join(" ")),
    );
    if (
      /\b(why|evidence|missing|unqualified|insufficient|qualified|review|explain)\b/.test(
        text,
      ) &&
      !/proposal|quote/.test(text)
    ) {
      const c =
        named ??
        (/missing|review|insufficient|unqualified/.test(text)
          ? sample.find((x) => s.results.includes(x.id) && !qualifies(x))
          : company(s.selected));
      if (!c || !s.results.includes(c.id))
        throw Error("Choose a company from the saved results.");
      if (qualifies(c)) select(c.id);
      reply(
        c.name +
          " · " +
          c.fact +
          (qualifies(c)
            ? " The sample also has a verified contact."
            : " A qualifying meal format and a verified contact are missing."),
      );
      s.suggestion = qualifies(c)
        ? "Show me its commercial history."
        : "Why did you select Green Table Kitchen?";
    } else if (
      /\b(history|timeline|crm|activities|interactions)\b/.test(text)
    ) {
      const c = select(named?.id ?? s.selected);
      reply(s.leads[c.id].ref + " · " + s.leads[c.id].history.join(" "));
    } else if (/\b(proposals?|quotes?|estimate)\b/.test(text)) {
      requireCap("prepare_proposal");
      if (
        !/^(please |can you |could you )?(prepare|make|write|draft|create|reopen|show|open|generate|build)\b/.test(
          text,
        ) ||
        /\b(send|publish|email|discount|delete|approve|sign|pay|call|forward)\b/.test(
          text,
        )
      )
        throw Error("Only proposal drafts are available. Nothing can be sent.");
      const target = text
        .replace(
          /^(please |can you |could you )?(prepare|make|write|draft|create|reopen|show|open|generate|build) (me )?((a|the|my|an) )?(commercial )?(proposal|quote|estimate)( for)?\s*/,
          "",
        )
        .replace(/[.?!]+$/, "");
      const matched = sample.filter(
        (c) =>
          company(c.id) &&
          (!target || ["this lead", "this company", "them"].includes(target)
            ? c.id === s.selected
            : clean(c.name).replace(/\.$/, "") === target),
      );
      if (matched.length !== 1)
        throw Error("Open a qualified CRM lead and use its full company name.");
      const c = select(matched[0].id),
        lead = s.leads[c.id];
      if (!lead.interest)
        throw Error("Record the simulated interest on this lead first.");
      const offer = currentOffer(catalog, profile.product);
      const prev = s.drafts[c.id];
      if (prev && prev.offer.id !== offer.id)
        throw Error("The offer has changed. Review the previous draft.");
      if (!prev) {
        const ref = "P-" + lead.ref.slice(2);
        s.drafts[c.id] = { ref, lead: lead.ref, offer: structuredClone(offer) };
        lead.history.push("Draft " + ref + " prepared for human review.");
      }
      s.view = "draft";
      reply(
        (prev ? "Reopened " : "Prepared ") +
          s.drafts[c.id].ref +
          " for " +
          c.name +
          ". " +
          (prev
            ? "No duplicate was created."
            : "Review the terms before taking any further action."),
      );
    } else {
      const scope = interpret(message, s.scope);
      requireCap(scope.kind === "reuse" ? "reuse_research" : "new_research");
      s.scope = scope;
      s.view = "brief";
      const ask = question(scope);
      reply(
        ask ||
          "Check the scope, then use the saved sample. No live search will run.",
      );
      s.suggestion = !scope.niche
        ? suggestion
        : !scope.cities?.length
          ? locationReply
          : "Use the saved sample.";
    }
  } else if (action.type === "qualify") {
    requireCap("reuse_research");
    requireCap("draft");
    if (question(s.scope)) throw Error("Complete the search scope first.");
    const matches = sample
      .filter(
        (c) => s.scope.cities.includes(c.city) && s.scope.niche === c.category,
      )
      .slice(0, s.scope.count);
    if (!matches.length) throw Error("No saved results match this scope.");
    s.results = matches.map((c) => c.id);
    s.applied = structuredClone(s.scope);
    s.view = "results";
    s.selected = null;
    let count = 0;
    for (const c of matches.filter(qualifies)) {
      count++;
      const existed = !!s.leads[c.id];
      const lead = (s.leads[c.id] ??= {
        ref: "L-105",
        account: "A-105",
        history: [],
      });
      if (!lead.contact) {
        Object.assign(lead, {
          contact: c.email,
          source: c.source,
          fact: c.fact,
          reused: existed,
          message:
            "Hi " +
            c.name +
            " team, I noticed your " +
            (c.signal === "kit" ? "weekly meal kits" : "frozen lunch bundles") +
            ". Would an online preorder page help you organize next week’s deliveries?",
        });
        lead.history.push(
          (existed ? "Reused" : "Created") +
            " " +
            lead.ref +
            " · Email matched the menu listing.",
          "First email drafted. Nothing sent.",
        );
      }
    }
    reply(
      count +
        " qualified, " +
        (matches.length - count) +
        " for review. Open a CRM lead to check its history.",
    );
    s.suggestion = "Why did you select " + matches[0].name + "?";
  } else if (action.type === "lead") {
    select(action.id);
  } else if (action.type === "interest") {
    const c = select(action.id),
      lead = s.leads[c.id];
    if (!lead.interest) {
      lead.history.push("Simulated first contact · Interested in a proposal.");
      lead.interest = true;
      reply(
        c.name +
          " is interested in a proposal in this scenario. Ask me for a draft.",
      );
    }
  } else if (action.type === "results" && s.results.length) {
    s.view = "results";
  } else if (action.type === "draft" && s.drafts[action.id]) {
    select(action.id);
    s.view = "draft";
  } else throw Error("That action is unavailable.");
  s.thread = s.thread.slice(-32);
  s.version++;
  return s;
}
