import { test, expect } from "@playwright/test";
test("abre a página provisória em português", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page.getByRole("heading", { name: "Fluent" })).toBeVisible();
});
