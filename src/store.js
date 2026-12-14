import { initial, handle } from "./domain.js";
import { hosted, integrated, remote, offline } from "./connection.js";
let db;
function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("pic-proof-v2", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("workspace");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function transaction(version, action) {
  if (integrated) {
    try {
      return await remote(version, action);
    } catch (e) {
      if (!hosted || action || history.state?.workspace) throw e;
      if (e.message.includes("expired")) return remote();
      offline();
    }
  }
  db ??= open();
  const conn = await db;
  return new Promise((resolve, reject) => {
    const tx = conn.transaction("workspace", action ? "readwrite" : "readonly");
    const table = tx.objectStore("workspace");
    const req = table.get("active");
    let result;
    req.onsuccess = () => {
      try {
        result = req.result ?? initial();
        if (action) {
          if (version !== result.version)
            throw Error(
              "Another tab changed this workspace. Review the latest record and try again.",
            );
          result = handle(result, action);
          result.activity = [
            ...(result.activity ?? []),
            {
              mode: "GUIDED_DEMO",
              events: [
                {
                  label:
                    {
                      lead: "CRM lead retrieved",
                      results: "Results reopened",
                      draft: "Existing draft recovered",
                      reset: "Workspace reset",
                    }[action.type] ??
                    result.thread.at(-1)?.text ??
                    "Workspace updated",
                },
              ],
            },
          ].slice(-12);
          table.put(result, "active");
        }
      } catch (e) {
        reject(e);
        tx.abort();
      }
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () =>
      reject(Error("Storage unavailable. Allow site data to save your work."));
  });
}
