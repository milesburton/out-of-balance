import { expect, test } from "@playwright/test";

for (const view of ["3d", "flat"]) {
  test(`the town runs a week and shows the pattern (${view})`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`/town.html?view=${view}`);
    if (view === "3d")
      await expect(page.locator("#stage[data-ready]")).toBeVisible({ timeout: 60_000 });
    await expect(page.locator("#ticker")).toContainText("A quiet week");
    await page.getByRole("button", { name: "Run a week" }).click();
    await expect(page.locator("#headline")).toContainText("Day 7", { timeout: 30_000 });
    await expect(page.locator("#ticker")).toContainText("Day ");
    await page.getByRole("button", { name: "Alder Cross" }).click();
    await expect(page.getByRole("heading", { name: /Alder Cross/ })).toBeVisible();
    await page.getByRole("button", { name: "Compare all branches" }).click();
    await expect(page.getByRole("heading", { name: "Across all branches" })).toBeVisible();
    expect(errors).toEqual([]);
  });
}
