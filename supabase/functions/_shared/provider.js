// English fixture adapter for the five-field PIC interpretation contract.
export const cities = ["Canoas", "Gravataí"];
export const clean = (s) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export const niche = "Meal delivery";
const intents = ["new", "reuse", "clarify", "unsupported"];
export function request(message, scope = {}) {
  if (typeof message !== "string" || !message.trim() || message.length > 240)
    throw Error("Use a request between 1 and 240 characters.");
  return {
    model: "local-fixture",
    store: false,
    max_output_tokens: 1024,
    input: [
      {
        role: "system",
        content:
          "Extract explicit meal delivery search fields only. Leave missing fields null. Never perform actions.",
      },
      {
        role: "user",
        content: JSON.stringify({ profile: "Astrid", scope, message }),
      },
    ],
    text: {
      format: {
        type: "json_schema",
        name: "commercial_agent_intent",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["intent", "niche", "cities", "state", "count"],
          properties: {
            intent: { type: "string", enum: intents },
            niche: { type: ["string", "null"] },
            cities: { type: ["array", "null"], items: { type: "string" } },
            state: { type: ["string", "null"] },
            count: { type: ["integer", "null"] },
          },
        },
      },
    },
  };
}
export function fixture(req) {
  const s = clean(JSON.parse(req.input[1].content).message);
  const excluded = cities.filter((c) =>
    new RegExp(
      "(?:exclude|skip|remove|without|omit|except|not|drop)\\s+" +
        clean(c) +
        "\\b",
    ).test(s),
  );
  const places = (
    excluded.length
      ? (JSON.parse(req.input[1].content).scope.cities ?? cities).filter(
          (c) => !excluded.includes(c),
        )
      : cities
  ).filter(
    (c) => excluded.length || new RegExp("\\b" + clean(c) + "\\b").test(s),
  );
  const amount = s
    .replace(/\b(pair|couple)\b/g, "two")
    .replace(/\bsingle\b/g, "one")
    .match(
      /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|zero)\b/,
    )?.[1];
  const count =
    amount == null
      ? null
      : Number.isNaN(+amount)
        ? "zero one two three four five six seven eight nine ten"
            .split(" ")
            .indexOf(amount)
        : +amount;
  const meals = /\b(meals?|lunch(es)?|food|cater(ers?|ing)|kitchens?)\b/.test(
    s,
  );
  const reuse = /\b(saved|reuse|sample|previous)\b/.test(s);
  const unsupportedPlace =
    /\b(?:in|near|around|only in)\s+(?!canoas\b|gravatai\b|southern brazil\b|rs\b|rio grande do sul\b)[a-z]/.test(
      s,
    );
  const blocked =
    (excluded.length && !places.length) ||
    unsupportedPlace ||
    /\b(send|email|call|publish|buy|pay|delete|discount|live|real|web|book|contact|export|message|dentists?|clinics?|hotels?|software companies|pizza|bakeries|banks?|proposal|quote|schedule|whatsapp)\b/.test(
      s,
    );
  const region = /\b(rs|rio grande do sul|southern brazil)\b/.test(s);
  const intent = blocked
    ? "unsupported"
    : reuse
      ? "reuse"
      : meals || /\b(find|search|look for|identify|show)\b/.test(s)
        ? "new"
        : places.length || region || amount
          ? "clarify"
          : "unsupported";
  const data = {
    intent,
    niche: meals ? niche : null,
    cities: places.length ? places : null,
    state: region || places.length ? "RS" : null,
    count,
  };
  return {
    status: "completed",
    output: [
      { content: [{ type: "output_text", text: JSON.stringify(data) }] },
    ],
  };
}
export function validate(response) {
  try {
    if (response.status !== "completed") throw Error();
    const items = response.output
      .flatMap((o) => o.content)
      .filter((o) => o.type === "output_text");
    if (items.length !== 1) throw Error();
    const p = JSON.parse(items[0].text);
    if (
      Object.keys(p).length === 5 &&
      intents.includes(p.intent) &&
      [null, niche].includes(p.niche) &&
      [null, "RS"].includes(p.state) &&
      (p.count === null || Number.isSafeInteger(p.count)) &&
      (p.cities === null ||
        (Array.isArray(p.cities) &&
          p.cities.length <= 2 &&
          p.cities.every((c) => cities.includes(c))))
    )
      return p;
  } catch {
    /* Normalize malformed envelopes to a single safe error. */
  }
  throw Error("Invalid interpretation. Your previous request is unchanged.");
}
export function interpret(message, scope = {}, provider = fixture) {
  const p = validate(provider(request(message, scope)));
  if (p.intent === "unsupported")
    throw Error(
      "Try a meal delivery search in Canoas or Gravataí. Live research, sending and other actions are unavailable.",
    );
  const merged = { ...scope };
  if (/weekly/i.test(message)) merged.weekly = true;
  for (const field of ["count", "niche", "cities", "state"])
    if (p[field] !== null) merged[field] = p[field];
  if (merged.count != null && (merged.count < 1 || merged.count > 5))
    throw Error("Choose one to five companies. This sample contains three.");
  if (merged.cities) merged.cities = [...new Set(merged.cities)];
  if (p.intent !== "clarify") merged.kind = p.intent;
  merged.count ??= 5;
  return merged;
}
