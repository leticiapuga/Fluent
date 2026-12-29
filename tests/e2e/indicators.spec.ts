import { test, expect } from "@playwright/test";
import { commerceSandbox } from "../commerce-fixtures";
test.skip(process.env.FLUENT_LOCAL_TESTS !== "1", "Requer Supabase local");
test("indicadores por perfil, período vazio, filtros e layout móvel", async ({
  page,
}) => {
  const s = commerceSandbox();
  try {
    await page.setViewportSize({ width: 375, height: 820 });
    for (const role of ["administrador", "professor", "atendente", "aluno"]) {
      const user = await s.user(role);
      await page.context().clearCookies();
      await page.goto("/entrar");
      await page.getByLabel("E-mail").fill(user.email);
      await page.getByLabel("Senha", { exact: true }).fill(user.password);
      await page.getByRole("button", { name: "Entrar" }).click();
      await expect(page).toHaveURL(new RegExp("/area/" + role + "$"));
      if (role === "aluno") {
        await page.goto("/area/indicadores");
        await expect(page).toHaveURL(/area\/aluno/);
        continue;
      }
      await page.getByRole("link", { name: "Indicadores" }).click();
      if (role === "administrador") {
        const buyer = await s.student();
        const order = crypto.randomUUID();
        const product = crypto.randomUUID();
        await s.db
          .from("products")
          .insert({
            id: product,
            slug: s.prefix,
            title: "Curso do painel",
            summary: "Resumo",
            description: "Teste",
            kind: "curso",
            language: "ingles",
            level: "A1",
            cover: 0,
            price_cents: 5000,
            access_days: 365,
          })
          .throwOnError();
        await s.db
          .from("orders")
          .insert({
            id: order,
            student_id: buyer.id,
            request_id: crypto.randomUUID(),
            student_name: "Aluno temporário",
            email: buyer.email,
            total_cents: 12345,
            state: "aprovado",
            paid_at: "2001-05-02T12:00:00Z",
          })
          .throwOnError();
        await s.db
          .from("order_items")
          .insert({
            order_id: order,
            product_id: product,
            title: "Curso do painel",
            kind: "curso",
            price_cents: 12345,
            access_days: 30,
          })
          .throwOnError();
        await expect(
          page.getByRole("navigation", { name: "Painéis" }).getByRole("link"),
        ).toHaveCount(4);
        await page.getByLabel("Data inicial").fill("2001-05-01");
        await page.getByLabel("Data final").fill("2001-05-02");
        await page.getByText("Aplicar período").click();
        await expect(page).toHaveURL(/inicio=2001-05-01/);
        await expect(page.getByText("R$ 123,45", { exact: true })).toHaveCount(2);
        await expect(page.getByText("1. Curso do painel")).toBeVisible();
        await expect(page.getByText(buyer.email)).toHaveCount(0);
        expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(
          375,
        );
        for (const name of ["Educação", "Atendimento", "Automações"]) {
          await page.getByRole("link", { name, exact: true }).click();
          await expect(page.getByRole("link", { name, exact: true })).toHaveAttribute(
            "aria-current",
            "page",
          );
          await expect(page.getByText(/Não há dados elegíveis/)).toBeVisible();
        }
      } else {
        await expect(
          page.getByRole("heading", {
            name: role === "professor" ? "Meus cursos" : "Meu atendimento",
          }),
        ).toBeVisible();
        await expect(page.getByRole("link", { name: "Comercial" })).toHaveCount(0);
      }
      expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(
        375,
      );
      await page.goto(
        "/area/indicadores?area=comercial" +
          (role === "administrador" ? "&inicio=invalido" : ""),
      );
      await expect(page.getByText(/Filtro inválido/)).toBeVisible();
    }
  } finally {
    await s.cleanup();
  }
});
