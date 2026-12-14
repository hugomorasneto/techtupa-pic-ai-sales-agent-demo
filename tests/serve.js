import { once } from "node:events";
import { preview } from "../tools/http.js";
export default async function setup() {
  preview.listen(4197, "127.0.0.1");
  await once(preview, "listening");
  return async () => {
    const closed = once(preview, "close");
    preview.close();
    preview.closeAllConnections();
    await closed;
  };
}
