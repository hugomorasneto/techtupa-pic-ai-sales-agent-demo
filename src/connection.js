// The hosted bearer belongs to this history entry. Only a signed, non-authorizing
// quota ticket is shared across tabs. Local regression tests share a workspace.
const local = location.origin === "http://127.0.0.1:4188";
const url =
  new URLSearchParams(location.search).get("guided") === "1"
    ? null
    : local
      ? "http://127.0.0.1:4191/"
      : document.querySelector('meta[name="pic-edge"]')?.content;
export const hosted = Boolean(url && !local);
export let storage = local
  ? "Supabase Local"
  : hosted
    ? "Supabase Cloud"
    : "This browser";
export let integrated = Boolean(url);
const name = "pic-agents-session-v3";
let guided = hosted && history.state?.guided,
  available = false;
export function useGuided() {
  guided = true;
  if (hosted) history.replaceState({ ...history.state, guided: true }, "");
}
export function offline() {
  integrated = false;
  storage = "This browser";
}
export async function remote(revision, action) {
  return navigator.locks.request(name, async () => {
    const token = local ? localStorage.getItem(name) : history.state?.workspace;
    const ticket = hosted ? localStorage.getItem(name + "-quota") : null;
    if (!token && action)
      throw Error("Your session expired. Reload to start again.");
    const live = available && !guided && action?.type === "ask";
    // A refresh cannot submit another paid request for an unresolved turn.
    const prior = hosted && history.state?.pending;
    const id =
      prior?.revision === revision && live ? prior.id : crypto.randomUUID();
    if (live && hosted)
      history.replaceState({ ...history.state, pending: { id, revision } }, "");
    let response, data;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "x-pic-session": token } : {}),
          ...(ticket ? { "x-pic-visitor": ticket } : {}),
        },
        body: JSON.stringify({ id, action, revision, live }),
        redirect: "error",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(52000),
      });
      data = await response.json();
    } catch {
      throw Error(
        "Connection interrupted. Reload to check your last saved change or continue in guided mode.",
      );
    }
    if (response.status === 401) {
      if (local) localStorage.removeItem(name);
      else history.replaceState(null, "");
    }
    if (!response.ok) {
      if (hosted && [400, 422, 429].includes(response.status))
        history.replaceState({ ...history.state, pending: null }, "");
      throw Error(
        data.error ||
          "Workspace unavailable. Reload or continue in guided mode.",
      );
    }
    available = data.enabled;
    if (local) localStorage.setItem(name, data.session);
    else {
      if (data.ticket) localStorage.setItem(name + "-quota", data.ticket);
      const pending = action ? null : history.state?.pending;
      if (pending && pending.revision === data.state.version) guided = true;
      history.replaceState(
        { workspace: data.session, guided, pending: null },
        "",
      );
    }
    return { ...data.state, enabled: available && !guided };
  });
}
