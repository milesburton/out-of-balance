import { expect, test } from "@playwright/test";

test("the story page is reachable and links to BBC coverage", async ({ page }) => {
  await page.goto("/?view=flat");
  await page.getByRole("link", { name: "What really happened" }).click();
  await expect(page.getByRole("link", { name: /BBC News/ })).toHaveAttribute(
    "href",
    "https://www.bbc.co.uk/news/business-56718036"
  );
  await expect(page.getByRole("link", { name: /Panorama/ })).toBeVisible();
});
