import { chromium } from "playwright";
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";
const url = "http://127.0.0.1:4188/pic-agents/";
const browser = await chromium.launch();
try {
  const open = async (context) => {
    const page = await context.newPage();
    page.setDefaultTimeout(4500);
    page.on("pageerror", () => assert.fail("page error"));
    await page.goto(url);
    await page.waitForSelector("#desk h2");
    assert.match(await page.innerText("#mode"), /Guided demo/);
    return page;
  };
  const ctx = await browser.newContext(),
    a = await open(ctx),
    b = await open(browser);
  async function click(page, sel) {
    await page.locator(sel).first().click();
    await page.waitForFunction(
      () => !document.querySelector("#submit").disabled,
    );
    if (await page.isVisible("#error"))
      throw Error(await page.innerText("#error"));
  }
  for (const s of [
    "#submit",
    "#submit",
    "[data-action=qualify]",
    "#submit",
    "#submit",
    "[data-action=interest]",
  ])
    await click(a, s);
  const tab = await open(ctx);
  await Promise.all([a.click("#submit"), tab.click("#submit")]);
  await a.waitForTimeout(900);
  assert.equal(
    Number(await a.isVisible("#error")) + Number(await tab.isVisible("#error")),
    1,
  );
  await a.reload();
  await a.waitForSelector(".price");
  await click(a, "#submit");
  assert.match(await a.innerText("#thread"), /Reopened P-104/);
  await a.click("#activity summary");
  await a.click("#activity details summary");
  assert.equal(
    (
      await new AxeBuilder({ page: a })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze()
    ).violations.length,
    0,
  );
  await b.reload();
  await b.waitForSelector("#desk h2");
  assert.match(await b.innerText("#desk"), /From prospect/);
  await click(b, "#submit");
  await b.click("#reset");
  await click(b, "#confirm .primary");
  await a.reload();
  await a.waitForSelector(".price");
  assert.match(await a.innerText("#desk"), /L-104/);
  console.log(
    "PASS · Deno → PostgREST → Supabase Local, stale tab, two visitors, reset, draft recovery, expanded activity",
  );
} finally {
  await browser.close();
}
