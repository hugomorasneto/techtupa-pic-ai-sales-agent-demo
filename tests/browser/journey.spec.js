import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const go = async (page) => {
  await page.goto("./");
  await expect(page.locator("#desk")).not.toBeEmpty();
};
const click = (page, s) => page.locator(s).first().click();
const ask = (page) => click(page, "#submit");
async function run(page) {
  await ask(page);
  await expect(page.locator("#thread")).toContainText("Which cities");
  await ask(page);
  await expect(page.locator("#desk")).toContainText("Canoas and Gravataí");
  await click(page, "[data-action=qualify]");
  await expect(page.locator("#desk")).toContainText("2 qualified");
  await click(page, "[data-action=lead]");
  await expect(page.locator("#desk")).toContainText("Lead reused");
  await click(page, "[data-action=interest]");
  await expect(page.locator("#desk")).toContainText("Interested");
}
async function accessible(page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    results.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
}
for (const width of [1440, 390, 320])
  test("review journey at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const issues = [];
    page.on("pageerror", (e) => issues.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") issues.push(m.text());
    });
    page.on("request", (r) => {
      if (r.method() !== "GET" || new URL(r.url()).host !== "127.0.0.1:4197")
        issues.push("Unexpected network");
    });
    await go(page);
    await accessible(page);
    await run(page);
    await ask(page);
    await expect(page.locator("#desk")).toContainText("P-104");
    await ask(page);
    await expect(page.locator("#thread")).toContainText("Reopened P-104");
    await page.reload();
    await expect(page.locator("#desk")).toContainText("L-104");
    await expect(page.locator("#desk")).toContainText("Human review");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await accessible(page);
    await click(page, "[data-action=lead]");
    await expect(page.locator(".log")).toContainText("Draft P-104");
    expect(issues).toEqual([]);
  });
test("two tabs reject a stale draft and a stale reset", async ({
  page,
  context,
}) => {
  await go(page);
  await run(page);
  const other = await context.newPage();
  await go(other);
  await Promise.all([ask(page), ask(other)]);
  await expect
    .poll(
      async () =>
        Number(await page.locator("#error").isVisible()) +
        Number(await other.locator("#error").isVisible()),
    )
    .toBe(1);
  await page.reload();
  await expect(page.locator("#desk")).toContainText("P-104");
  await click(page, "#reset");
  await click(page, "#confirm .primary");
  await expect(page.locator("#desk")).toContainText("From prospect");
  await ask(other);
  await expect(other.locator("#error")).toContainText("Another tab");
  await expect(other.locator("#desk")).toContainText("From prospect");
});
test("separate visitors, reset and repetition", async ({
  browser,
  page,
  baseURL,
}) => {
  await go(page);
  await run(page);
  const visitor = await browser.newPage({ baseURL });
  await go(visitor);
  await expect(visitor.locator("#desk")).toContainText("From prospect");
  await run(visitor);
  await click(visitor, "#reset");
  await click(visitor, "#confirm .primary");
  await expect(visitor.locator("#desk")).toContainText("From prospect");
  await run(visitor);
  await page.reload();
  await expect(page.locator("#desk")).toContainText("Interested");
  await visitor.close();
});
test("keyboard, errors, focus recovery and escaped input", async ({ page }) => {
  await go(page);
  await page.locator("#help").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#info")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#help")).toBeFocused();
  const input = page.locator("textarea");
  await input.fill("Send a message");
  await input.press("Enter");
  await expect(page.locator("#error")).toBeVisible();
  await input.fill("Find two meal suppliers in Canoas <img src=x>");
  await input.press("Enter");
  await expect(page.locator("#thread img")).toHaveCount(0);
  await expect(page.locator("#desk")).toContainText("Up to 2");
  await page.keyboard.press("Tab");
  await expect(page.locator("[data-action=qualify]")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("article")).toHaveCount(2);
  await accessible(page);
});

test("proposal shortcuts request and reopen the same draft", async ({
  page,
}) => {
  await go(page);
  await run(page);
  await click(page, "[data-action=focus]");
  await expect(page.locator("#desk")).toContainText("P-104");
  await click(page, "[data-action=focus]");
  await expect(page.locator("#thread")).toContainText("Reopened P-104");
});
