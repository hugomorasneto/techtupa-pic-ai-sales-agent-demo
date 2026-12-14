import { test, expect } from "@playwright/test";
import { initial } from "../../src/domain.js";
const mount = async (page) => {
  await page.route("**/pic-agents/", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: (await response.text()).replace(
        "<head>",
        '<head><meta name="pic-edge" content="/fixture">',
      ),
    });
  });
};
test("offline entry keeps guided workflow available", async ({ page }) => {
  await mount(page);
  await page.route("**/fixture", (r) => r.abort());
  await page.goto("./");
  await expect(page.locator("#notice")).toContainText("Cloud unavailable");
  await page.click("#submit");
  await expect(page.locator("#thread")).toContainText("Which cities");
});
test("double click, refresh during generation and interrupted response cannot auto-rebill", async ({
  page,
}) => {
  await mount(page);
  let count = 0,
    release;
  const barrier = new Promise((r) => (release = r));
  await page.route("**/fixture", async (route) => {
    const { action, live } = route.request().postDataJSON();
    if (action && live) {
      count++;
      await barrier;
      return route.abort().catch(() => {});
    }
    await route.fulfill({
      json: { session: "fixture", enabled: true, state: initial() },
    });
  });
  await page.goto("./");
  await expect(page.locator("#mode")).toHaveText("OpenAI ready");
  await page.locator("#submit").dblclick();
  await expect.poll(() => count).toBe(1);
  await page.reload({ waitUntil: "domcontentloaded" });
  release();
  await expect(page.locator("#mode")).toHaveText("Guided demo");
  await page.click("#submit");
  await expect(page.locator("#submit")).toBeEnabled();
  expect(count).toBe(1);
});
test("provider outage resumes guided in the same workspace", async ({
  page,
}) => {
  await mount(page);
  const requests = [];
  await page.route("**/fixture", async (route) => {
    const { action, live } = route.request().postDataJSON();
    if (action)
      requests.push([live, route.request().headers()["x-pic-session"]]);
    if (live)
      return route.fulfill({
        status: 503,
        json: { error: "Continue in guided mode." },
      });
    await route.fulfill({
      json: { session: "fixture", enabled: true, state: initial() },
    });
  });
  await page.goto("./");
  await expect(page.locator("#mode")).toHaveText("OpenAI ready");
  await page.click("#submit");
  await page.click("#fallback");
  await page.click("#submit");
  await expect(page.locator("#submit")).toBeEnabled();
  expect(requests).toEqual([
    [true, "fixture"],
    [false, "fixture"],
  ]);
});
