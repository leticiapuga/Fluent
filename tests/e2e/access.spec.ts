import { test, expect } from "@playwright/test";
test("cadastro público só oferece os campos de aluno", async ({ page }) => {
  await page.goto("/cadastro");
  await expect(page.locator("input:visible")).toHaveCount(4);
  await expect(page.getByRole("combobox")).toHaveCount(0);
});
test("visitante não acessa a administração", async ({ page }) => {
  await page.goto("/area/administrador");
  await expect(page).toHaveURL(/\/entrar\?aviso=(sessao|config)/);
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
});
