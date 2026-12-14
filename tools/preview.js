import { chromium } from "playwright";
const browser = await chromium.launch();
for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", console.error);
  await page.goto("http://127.0.0.1:4188/pic-agents/");
  for (const [i, selector] of [
    "",
    "#submit",
    "#submit",
    "[data-action=qualify]",
    "[data-action=lead]",
    "[data-action=interest]",
    "#submit",
    "#submit",
  ].entries()) {
    if (selector) await page.locator(selector).first().click({ timeout: 2200 });
    await page.waitForSelector("#desk h2");
    await page.waitForFunction(
      () => !document.querySelector("#submit").disabled,
    );
    console.log(
      i,
      await page.locator("#desk h2").textContent({ timeout: 2000 }),
      await page.evaluate(() => [
        document.body.scrollWidth,
        document.body.scrollHeight,
      ]),
    );
    await page.screenshot({
      path: "work/v2/" + width + "-" + i + ".png",
      fullPage: true,
    });
  }
}
await browser.close();
