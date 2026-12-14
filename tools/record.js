// Capture real Chromium compositor frames at their observed times. Only the pointer is added.
import { chromium } from "playwright";
import { resolve } from "node:path";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
if (process.argv[3] !== "--authorized")
  throw Error("Supervised recording requires approval");
const dir = resolve(process.argv[2] || "work");
mkdirSync(dir + "/frames", { recursive: true });
const timeline = JSON.parse(readFileSync(dir + "/timeline.json"));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 872 },
    deviceScaleFactor: 4 / 3,
    bypassCSP: true,
  });
  page.setDefaultTimeout(45000);
  await page.route("**/*", (route) =>
    [
      "https://hugomorasneto.github.io",
      "https://wevftopovzezgcgtbvse.supabase.co",
    ].includes(new URL(route.request().url()).origin)
      ? route.continue()
      : route.abort(),
  );
  const receipts = [];
  page.on("response", async (response) => {
    if (
      response.url().endsWith("/astrid") &&
      response.request().method() === "POST" &&
      response.ok()
    ) {
      const result = await response.json();
      const run = result.state?.activity?.at(-1);
      if (run) receipts.push({ ...run, id: undefined });
    }
  });
  await page.goto(
    "https://hugomorasneto.github.io/techtupa-pic-ai-sales-agent-demo/",
  );
  await page.waitForSelector("#desk h2");
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    const pointer = document.createElement("div");
    pointer.style.cssText =
      "position:fixed;top:0;left:0;z-index:1000;pointer-events:none;filter:drop-shadow(0 2px 3px #0009);transform:translate(80px,120px)";
    pointer.innerHTML =
      '<svg viewBox="0 0 28 34" style="width:24px;height:30px"><path d="M3 2L25 20H15L20 30L15 32L10 21L3 28Z" fill="white" stroke="#151b32" stroke-width="1.5"/></svg>';
    document.body.append(pointer);
    document.addEventListener(
      "mousemove",
      (e) =>
        (pointer.style.transform =
          "translate(" + e.clientX + "px," + e.clientY + "px)"),
    );
    document.addEventListener("mousedown", () =>
      pointer.animate([{ scale: 1 }, { scale: 0.76 }, { scale: 1 }], {
        duration: 270,
      }),
    );
  });
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  let start = Date.now();
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    const frame = "frames/f" + frames.length + ".jpg";
    writeFileSync(dir + "/" + frame, Buffer.from(data, "base64"));
    frames.push({ frame, t: metadata.timestamp - start / 1000 });
  });
  await cdp.send("Page.startScreencast", {
    format: "jpeg",
    quality: 97,
    everyNthFrame: 1,
  });
  await page.waitForTimeout(500);
  start = Date.now();
  const now = () => (Date.now() - start) / 1000;
  const until = (t) => page.waitForTimeout(Math.max(0, (t - now()) * 1000));
  let x = 80,
    y = 120;
  async function move(t, selector, click = false, dx = 0.5, dy = 0.5) {
    const loc = page.locator(selector).first();
    const b = await loc.boundingBox();
    const nx = b.x + b.width * dx,
      ny = b.y + b.height * dy;
    assert(ny < 872);
    await until(t - 0.86);
    const t0 = now();
    for (let i = 1; i <= 32; i++) {
      const p = i / 32,
        w = p * p * (3 - 2 * p);
      await until(t0 + 0.81 * p);
      await page.mouse.move(
        x + (nx - x) * w,
        y + (ny - y) * w - 16 * Math.sin(Math.PI * p),
      );
    }
    x = nx;
    y = ny;
    if (click) {
      await until(t);
      await page.mouse.click(x, y, { delay: 95 });
      await page.waitForFunction(
        () => !document.querySelector("#submit").disabled,
      );
      await page.waitForTimeout(140);
      console.log(
        selector,
        now(),
        await page.locator("#desk h2").textContent(),
      );
      assert(!(await page.locator("#error").isVisible()));
    }
  }
  const at = (n) => timeline[n - 1].start;
  const shot = async (i) =>
    page.screenshot({ path: dir + "/screen-" + i + ".png" });
  async function ask(t, text) {
    await until(t - 1);
    if (text) await page.fill("#message", text);
    await move(t, "#submit", true);
    assert.equal(await page.innerText("#mode"), "Live AI");
    console.log(
      (await page.innerText("#thread .line:last-child")).slice(0, 115),
    );
  }
  assert.equal(await page.innerText("#mode"), "OpenAI ready");
  await ask(2.4);
  await shot("scope");
  await move(at(4), "#thread .line:last-child", false, 0.83, 0.8);
  await move(at(6), "#message", false, 0.65, 0.73);
  await ask(at(7));
  await shot("qualification");
  await move(at(9), "article .chip");
  await move(at(11), "article:last-child .chip");
  await ask(at(12), "Why did you select Green Table Kitchen?");
  await shot("evidence");
  await move(at(14) + 0.6, ".evidence", false, 0.75, 0.88);
  await ask(at(15), "Show me its commercial history.");
  await shot("crm");
  await move(at(16) + 1, ".log", false, 0.78, 0.65);
  await move(at(17) + 0.8, "[data-action=interest]", true);
  await move(at(18), ".log li:last-child", false, 0.9, 0.75);
  await ask(at(19));
  await shot("proposal");
  await move(at(21), ".price", false, 0.8, 0.75);
  await ask(at(22) - 0.9);
  await shot("recovery");
  await move(at(23) + 0.3, "#activity summary", true);
  await move(at(23) + 1.7, "#activity details summary", true);
  await shot("activity");
  assert((await page.innerText("#desk")).includes("L-104"));
  await move(at(24) + 1, ".note", false, 0.82, 0.8);
  await until(timeline.at(-1).end + 1.3);
  await cdp.send("Page.stopScreencast");
  writeFileSync(dir + "/receipts.json", JSON.stringify(receipts, null, 2));
  assert(frames.length > 100);
  frames[0].t = 0;
  writeFileSync(dir + "/capture.json", JSON.stringify(frames));
  console.log(frames.length, frames.at(-1).t);
} finally {
  await browser.close();
}
