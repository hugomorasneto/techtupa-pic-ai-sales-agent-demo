export const agent = {
  name: "Astrid",
  product: "weekly",
  capabilities: ["new_research", "reuse_research", "draft", "prepare_proposal"],
};
export const sample = [
  {
    id: "GT",
    name: "Green Table Kitchen",
    city: "Canoas",
    category: "Meal delivery",
    fact: "Weekly meal kits available for preorder every Friday.",
    signal: "kit",
    source: "greentable.example/menu",
    email: "orders@greentable.example",
  },
  {
    id: "FR",
    name: "Fresh Route Meals",
    city: "Gravataí",
    category: "Meal delivery",
    fact: "Frozen lunch bundles for scheduled delivery.",
    signal: "frozen",
    source: "freshroute.example/weekly",
    email: "hello@freshroute.example",
  },
  {
    id: "HL",
    name: "Harbor Lunch Co.",
    city: "Canoas",
    category: "Meal delivery",
    fact: "Daily lunch menu only. No scheduled orders or bundles listed.",
    signal: null,
    source: "harborlunch.example/menu",
    email: null,
  },
];
export const offers = [
  {
    id: "plan-1",
    product: "weekly",
    current: true,
    name: "Feito Pra Semana",
    price: 149,
    scope:
      "Online menu, weekly preorders and an order dashboard for one kitchen.",
    terms: "Monthly billing in BRL. Cancel before the next billing date.",
  },
];
export const suggestion =
  "Find three meal delivery businesses that could benefit from online ordering.";
export const locationReply =
  "Canoas and Gravataí, in southern Brazil. Prioritize weekly meal packages.";
