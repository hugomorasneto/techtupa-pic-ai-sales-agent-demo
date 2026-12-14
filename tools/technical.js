import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const data = (file, type) =>
  "data:" + type + ";base64," + readFileSync(file).toString("base64");
const stills = [
  [
    "A sales request becomes a draft",
    "Astrid  /  Tech Tupã PIC",
    "proposal",
    ["OpenAI Responses API", "Supabase Cloud", "Synthetic records"],
  ],
  [
    "What crosses the network",
    "Browser → Edge Function",
    "scope",
    ["Versioned command", "Session check", "Budget reservation"],
  ],
  [
    "A bounded tool call",
    "search_saved_opportunities",
    "scope",
    ["Cities and quantity", "Weekly preference", "Four tools per turn"],
  ],
  [
    "Evidence before outreach",
    "get_qualification_evidence",
    "qualification",
    ["Weekly kits qualify", "Missing evidence", "Human review"],
  ],
  [
    "The handoff to sales",
    "get_commercial_history",
    "crm",
    ["Existing lead L-104", "Simulated interest", "Offer from Postgres"],
  ],
  [
    "What a retry returns",
    "prepare_proposal_draft",
    "activity",
    ["Same draft P-104", "Actual token usage", "No delivery tool"],
  ],
  [
    "Competing requests",
    "SQL  /  Transaction checks",
    "recovery",
    ["Revision checked", "Stale write blocked", "6 visitors · 1 reserve"],
  ],
  [
    "From tests to GitHub Pages",
    "GitHub Actions  /  4a1be49",
    "",
    ["No paid calls in CI", "Guided fallback", "Live cloud receipts"],
  ],
];
for (const [i, [title, tag, img, items]] of stills.entries()) {
  const body =
    i === 2
      ? '<article>astrid/agent.js · Responses API<br><code class="snippet">strict: true,<br>parallel_tool_calls: false,<br>max_output_tokens: 400,<br>store: false</code></article>'
      : i === 6
        ? '<article>astrid_public.sql · transaction<br><code class="snippet">perform pg_advisory_xact_lock(601444);</code><br>Reserve $0.075 before inference<br>Settle measured usage or retain the hold</article>'
        : img
          ? '<img class="app" src="' +
            data("docs/screenshots/" + img + ".png", "image/png") +
            '">'
          : "<article>Automated checks · 49236539266<br><code>36 + 2</code> Node and Deno tests<br><code>55</code> SQL checks<br><code>10</code> Playwright scenarios<br><code>409</code> Cloud stale write rejected</article>";
  await page.setContent(`<style>
@font-face{font-family:Inter;src:url(${data("dist/inter.woff2", "font/woff2")})}
body{margin:0;background:#070e1b;color:#f8faff;font:32px Inter;padding:65px 80px}
header{display:flex;align-items:center;gap:18px;color:#d1c0fa;font-size:28px}header img{width:66px}header b{margin-left:auto;color:#f1d184}
h1{font-size:72px;letter-spacing:-3px;margin:26px 0 46px}section{display:flex;align-items:center;gap:62px}
.app,article{width:1150px;border:2px solid #304361;border-radius:18px}
article{box-sizing:border-box;padding:80px;background:#101d31;font-size:40px;line-height:2.55}code{color:#75dfba;display:inline-block;width:160px}
.snippet{display:inline;font-size:36px}aside{flex:1}strong{display:block;color:#bdacfd;font-size:30px;overflow-wrap:anywhere;margin-bottom:42px}
p{border-top:1px solid #304361;padding:30px 0;margin:0;font-size:33px}span{color:#72dfba;margin-right:20px}
</style><header><img src="${data("src/mark.svg", "image/svg+xml")}">Tech Tupã PIC &nbsp; / &nbsp; Technical walkthrough <b>0${i + 1} &nbsp; / &nbsp; 08</b></header><h1>${title}</h1><section>${body}<aside><strong>${tag}</strong>${items.map((it, j) => "<p><span>0" + (j + 1) + "</span>" + it + "</p>").join("")}</aside></section>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "work/technical/shot" + i + ".png" });
}
await browser.close();
