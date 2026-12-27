import { test, expect } from "@playwright/test";
test("destaca requisitos pendentes só após tentar cadastrar", async ({ page }) => {
  await page.goto("/cadastro");
  const password = page.locator('input[name="senha"]');
  const rules = page.locator("#password-rules li");
  await password.fill("Abcdefgh");
  await expect(rules.filter({ hasText: "✓" })).toHaveCount(3);
  await expect(rules.last()).toHaveClass(/text-muted/);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(rules.filter({ hasText: "✕" })).toHaveCount(2);
  await expect(rules.last()).toHaveClass(/text-red-700/);
  await password.fill("Abcdefgh1!");
  await expect(page.locator("#password-rules .text-primary")).toHaveCount(5);
  await page.getByLabel("Confirmar senha").fill("Abcdefgh1!");
  await expect(page.locator("#match")).toHaveClass(/text-primary/);
});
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
