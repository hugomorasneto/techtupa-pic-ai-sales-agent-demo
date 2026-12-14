import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from "node:fs";
mkdirSync("dist", { recursive: true });
for (const f of [
  "app.js",
  "connection.js",
  "domain.js",
  "index.html",
  "mark.svg",
  "provider.js",
  "sample.js",
  "store.js",
  "style.css",
])
  copyFileSync(
    (["domain.js", "sample.js", "provider.js"].includes(f)
      ? "supabase/functions/_shared/"
      : "src/") + f,
    "dist/" + f,
  );
if (process.argv.includes("--pages")) {
  const f = "dist/index.html",
    edge = "https://wevftopovzezgcgtbvse.supabase.co/functions/v1/astrid";
  writeFileSync(
    f,
    readFileSync(f, "utf8")
      .replace("<head>", '<head><meta name="pic-edge" content="' + edge + '">')
      .replace("connect-src 'self'", "connect-src " + edge),
  );
} else if (process.env.PIC_EDGE_PROXY === "1") {
  const f = "dist/index.html";
  writeFileSync(
    f,
    readFileSync(f, "utf8").replace(
      "<head>",
      '<head><meta name="pic-edge" content="/api/astrid">',
    ),
  );
}
const icons = {};
for (const key of "orbit rotate-ccw circle-help map-pin arrow-up arrow-right building-2 check circle-check file-text users arrow-left history clipboard-list mail shield-check search messages-square list-filter x triangle-alert database pencil-line corner-down-left link-2".split(
  " ",
)) {
  icons[key] = readFileSync(
    "node_modules/lucide-static/icons/" + key + ".svg",
    "utf8",
  )
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace("<svg", '<svg aria-hidden="true"');
}
writeFileSync("dist/icons.js", "export default " + JSON.stringify(icons));
copyFileSync(
  "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  "dist/inter.woff2",
);
for (const [pack, file] of [
  ["@fontsource-variable/inter", "inter"],
  ["lucide-static", "lucide"],
])
  copyFileSync("node_modules/" + pack + "/LICENSE", "dist/" + file + ".txt");
console.log("Static files ready in dist/");
