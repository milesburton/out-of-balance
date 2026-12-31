import { expect, type Page, test } from "@playwright/test";

const tradeAndDeliver = async (page: Page): Promise<void> => {
  const take = page.getByRole("button", { name: "Take cash payment" });
  await [1, 2, 3, 4, 5, 6].reduce((done) => done.then(() => take.click()), Promise.resolve());
  const enter = page.getByRole("button", { name: "Enter" });
  const pressUntilClosed = async (): Promise<void> => {
    if (!(await enter.isVisible())) return;
    await enter.click();
    await pressUntilClosed();
  };
  await pressUntilClosed();
  await page.getByRole("button", { name: "Transfer cash" }).click();
};

for (const view of ["3d", "flat"]) {
  test(`is blamed on system records alone, then prevents it on replay (${view})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`/?seed=1&view=${view}`);
    await expect(page.locator("body.three")).toHaveCount(view === "3d" ? 1 : 0);
    // CI renders in software, which is slow: wait for the scene to finish loading.
    if (view === "3d")
      await expect(page.locator("#stage[data-ready]")).toBeVisible({ timeout: 60_000 });
    await tradeAndDeliver(page);
    await page.getByRole("button", { name: "Dispute" }).click();
    await page.getByLabel("Central record").check();
    await page.getByLabel("Your receipt roll").check();
    await expect(page.getByLabel("Delivery slip")).toHaveCount(0);
    await page.getByRole("button", { name: "Submit the dispute" }).click();
    await expect(page.getByRole("heading", { name: "Short, and it looks like you" })).toBeVisible();
    await page.getByLabel(/same pouch ID twice/).check();
    await expect(page.getByLabel(/cash centre's list/)).toBeDisabled();
    await page.getByRole("button", { name: "Replay the day" }).click();
    await tradeAndDeliver(page);
    await page.getByRole("button", { name: "Close the day" }).click();
    await expect(page.getByRole("heading", { name: "The books balance" })).toBeVisible();
    await page.goto(`/?seed=1&view=${view}`);
    if (view === "3d")
      await expect(page.locator("#stage[data-ready]")).toBeVisible({ timeout: 60_000 });
    await tradeAndDeliver(page);
    await page.getByRole("button", { name: "Delivery pouch" }).click();
    await page.getByRole("button", { name: "Dispute" }).click();
    await page.getByLabel("Delivery slip").check();
    await page.getByLabel("Your receipt roll").check();
    await page.getByRole("button", { name: "Submit the dispute" }).click();
    await expect(page.getByRole("heading", { name: "Short, and you proved why" })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("a remote change is proved only with the signed log", async ({ page }) => {
  await page.goto("/?seed=2&view=flat");
  await tradeAndDeliver(page);
  await page.getByRole("button", { name: "Accept and make it good" }).click();
  await page.getByLabel(/Tamper-evident log/).check();
  await page.getByRole("button", { name: "Replay the day" }).click();
  await tradeAndDeliver(page);
  await page.getByRole("button", { name: "Dispute" }).click();
  await page.getByLabel("Signed log").check();
  await page.getByRole("button", { name: "Submit the dispute" }).click();
  await expect(page.getByRole("heading", { name: "Short, and you proved why" })).toBeVisible();
});

test("a one-sided transfer is prevented by writing both halves", async ({ page }) => {
  await page.goto("/?seed=3&view=flat");
  await tradeAndDeliver(page);
  await page.getByRole("button", { name: "Accept and make it good" }).click();
  await page.getByLabel(/both halves/).check();
  await page.getByRole("button", { name: "Replay the day" }).click();
  await tradeAndDeliver(page);
  await page.getByRole("button", { name: "Close the day" }).click();
  await expect(page.getByRole("heading", { name: "The books balance" })).toBeVisible();
});
