// Static builds use IndexedDB unless an explicit, same-origin Edge proxy is configured.
const local = location.origin === "http://127.0.0.1:4188";
const url = local
  ? "http://127.0.0.1:4191/"
  : document.querySelector('meta[name="pic-edge"]')?.content;
export const storage = local
  ? "Supabase Local"
  : url
    ? "Supabase"
    : "This browser";
export const integrated = Boolean(url);
const name = "pic-agents-session-v2";
let guided = false,
  available = false;
export function useGuided() {
  guided = true;
}
export async function remote(revision, action) {
  return navigator.locks.request(name, async () => {
    const token = localStorage.getItem(name);
    if (!token && action)
      throw Error("Your session expired. Reload to start again.");
    let response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "x-pic-session": token } : {}),
        },
        body: JSON.stringify({
          id: crypto.randomUUID(),
          action,
          revision,
          live: available && !guided,
        }),
        redirect: "error",
        signal: AbortSignal.timeout(50000),
      });
    } catch {
      throw Error(
        "Connection interrupted. Reload to check your last saved change.",
      );
    }
    if (response.status === 401) localStorage.removeItem(name);
    const data = await response.json();
    if (!response.ok) throw Error(data.error);
    available = data.enabled;
    localStorage.setItem(name, data.session);
    return { ...data.state, enabled: data.enabled && !guided };
  });
}
