import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test.skip(process.env.FLUENT_LOCAL_TESTS !== "1", "Requer catálogo local");
test("navega por páginas e preserva filtros nos detalhes", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Explorar catálogo").click();
  await expect(page.locator("main h3")).toHaveCount(12);
  await page.getByText("Próxima").click();
  await expect(page.getByRole("link", { name: "Anterior" })).toBeVisible();
  await expect(page).toHaveURL(/pagina=2/);
  await page.getByRole("button", { name: /^Idioma/ }).click();
  await page.getByRole("checkbox", { name: "Inglês" }).check();
  await page.getByRole("button", { name: /^Formato/ }).click();
  await page.getByRole("checkbox", { name: "Cursos" }).check();
  await page.getByRole("button", { name: /^Nível/ }).click();
  await page.getByRole("checkbox", { name: /A1/ }).check();
  await page.getByText("Aplicar filtros").click();
  await expect(page.locator("main h3")).toHaveCount(1);
  await page.getByText("Inglês do zero").click();
  await expect(page.getByText("Acesso por 365 dias")).toBeVisible();
  await page.goBack();
  await page.getByRole("button", { name: /^Idioma/ }).click();
  await expect(page.getByRole("checkbox", { name: "Inglês" })).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /^Idioma/ })).toBeFocused();
  await page.getByText("Limpar filtros").click();
  await page.waitForURL("**/catalogo");
  await page.getByRole("combobox").selectOption("menor");
  await expect(page.locator("main h3").first()).toHaveText("Primeiras frases em inglês");
});
test("busca no celular, menu por teclado e ausência de resultados", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  await page.getByLabel("Abrir menu").click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByLabel("Abrir menu").click();
  await page.getByRole("dialog").getByText("Catálogo").click();
  await expect(page).toHaveURL(/catalogo$/);
  await page.getByRole("button", { name: "Filtros" }).click();
  await page.getByRole("button", { name: /^Formato/ }).click();
  await page.getByRole("checkbox", { name: "E-books" }).check();
  await page.getByRole("searchbox").fill("espanhol para viagens");
  await page.getByRole("button", { name: "Pesquisar" }).click();
  await expect(page.locator("main h3")).toHaveText("Espanhol para viagens");
  await page.getByRole("searchbox").fill("zzzzz");
  await page.getByRole("searchbox").press("Enter");
  await expect(page.getByText("Nenhum resultado encontrado")).toBeVisible();
});
test("rascunho e produto inexistente retornam 404", async ({ page }) => {
  for (const slug of ["literatura-inglesa", "traducao-em-espanhol", "inexistente"]) {
    const response = await page.goto("/catalogo/" + slug);
    expect(response?.status()).toBe(404);
    await expect(page.getByText("Produto não encontrado")).toBeVisible();
  }
});
test("layout sem rolagem horizontal e verificações automatizadas de acessibilidade", async ({
  page,
}) => {
  test.setTimeout(90000);
  for (const path of [
    "/",
    "/catalogo",
    "/catalogo/ingles-do-zero",
    "/entrar",
    "/cadastro",
  ]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        path + " " + width,
      ).toBeLessThanOrEqual(width);
      if (width === 375 || width === 1440) {
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect
          .soft(
            violations.map((v) => [v.id, v.nodes[0]?.target]),
            path + " " + width,
          )
          .toEqual([]);
      }
    }
  }
});
