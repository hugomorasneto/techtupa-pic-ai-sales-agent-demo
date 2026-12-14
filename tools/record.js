// Capture real Chromium compositor frames at their observed times. Only the pointer is added.
import { chromium } from "playwright";
import { resolve } from "node:path";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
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
  page.setDefaultTimeout(3500);
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === "http://127.0.0.1:4186"
      ? route.continue()
      : route.abort(),
  );
  await page.goto("http://127.0.0.1:4186/pic-agents/");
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
      await page.waitForTimeout(220);
      console.log(
        selector,
        now(),
        await page.locator("#desk h2").textContent(),
      );
      assert(!(await page.locator("#error").isVisible()));
    }
  }
  const at = (n) => timeline[n - 1].start;
  await move(at(3), "#avatar", false, 0.85, 0.8);
  await move(at(4), "small", false, 0.95, 1.1);
  await move(at(5), "#message", false, 0.81, 0.7);
  await move(at(6) - 0.35, "#submit", true);
  await move(at(7), "#thread .line:last-child", false, 0.88, 0.95);
  await move(at(8) + 0.5, "#message", false, 0.84, 0.85);
  await move(at(9) - 0.65, "#submit", true);
  await move(at(9) + 1.2, "dl>div:nth-child(3)", false, 0.65, 0.6);
  await move(at(11) - 0.55, "[data-action=qualify]", true);
  await move(at(12) + 0.4, "article p", false, 0.74, 0.9);
  await move(at(13), "article:last-child .chip", false, 0.88, 1.15);
  await move(at(14) + 1.05, "[data-action=lead]", true);
  await move(at(15), ".evidence", false, 0.72, 0.8);
  await move(at(15) + 2.4, ".log", false, 0.8, 0.6);
  await move(at(16) + 0.6, ".paper", false, 0.93, 0.85);
  await move(at(17) + 2.05, "[data-action=interest]", true);
  await move(at(18), ".log li:last-child", false, 0.87, 0.85);
  await move(at(19), "#message", false, 0.92, 0.75);
  await move(at(20) - 0.6, "#submit", true);
  await move(at(20) + 1.2, ".offer h3", false, 0.63, 0.9);
  await move(at(21) + 0.4, ".price", false, 0.6, 0.87);
  await move(at(22) - 1, ".row .meta", false, 0.94, 1.2);
  await move(at(22) + 0.76, "#submit", true);
  await move(at(23), "#thread .line:last-child", false, 0.91, 0.94);
  assert(
    (await page.locator("#thread").innerText()).includes("Reopened P-104"),
  );
  await until(timeline.at(-1).end + 1.3);
  await cdp.send("Page.stopScreencast");
  assert(frames.length > 100);
  frames[0].t = 0;
  writeFileSync(dir + "/capture.json", JSON.stringify(frames));
  console.log(frames.length, frames.at(-1).t);
} finally {
  await browser.close();
}
