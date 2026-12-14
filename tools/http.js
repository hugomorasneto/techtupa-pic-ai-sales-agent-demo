import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const types = {
  html: "text/html",
  js: "text/javascript",
  svg: "image/svg+xml",
  css: "text/css",
  woff2: "font/woff2",
  txt: "text/plain",
};
export const preview = createServer(async (req, res) => {
  if (req.url === "/pic-agents") {
    res.writeHead(302, { Location: "/pic-agents/" });
    return res.end();
  }
  let name =
    req.url.split("?")[0].replace(/^\/(pic-agents\/)?/, "") || "index.html";
  try {
    if (
      !/^[a-z0-9-]+\.(js|html|svg|css|woff2|txt)$/.test(name) ||
      req.method !== "GET"
    )
      throw Error();
    let data = await readFile("dist/" + name);
    const local = req.socket.localPort === 4188;
    if (local && name === "index.html")
      data = Buffer.from(
        data
          .toString()
          .replace(
            "connect-src 'self'",
            "connect-src 'self' http://127.0.0.1:4191",
          ),
      );
    res.writeHead(200, {
      "Content-Type": types[name.split(".")[1]],
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": `default-src 'self'; connect-src 'self'${local ? " http://127.0.0.1:4191" : ""}; frame-ancestors 'none'; form-action 'none'; object-src 'none'; base-uri 'none'`,
    });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});
