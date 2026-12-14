import { initial, handle } from "./domain.js";
const db = new Promise((resolve, reject) => {
  const req = indexedDB.open("pic-proof-v1", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("workspace");
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
export async function transaction(version, action) {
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
