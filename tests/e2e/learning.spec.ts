import { PDFDocument } from "pdf-lib";
import { test, expect } from "@playwright/test";
import { commerceSandbox } from "../commerce-fixtures";
test.skip(process.env.FLUENT_LOCAL_TESTS !== "1", "Requer Supabase local");
test("menu recolhível e preferências do aluno", async ({ page }) => {
  const s = commerceSandbox();
  try {
    const student = await s.student();
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill(student.email);
    await page.getByLabel("Senha", { exact: true }).fill(student.password);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/area\/aluno$/);
    await expect(page.getByRole("heading", { name: "Minha biblioteca" })).toBeVisible();
    await page.getByLabel("Abrir menu").click();
    const mobile = page.getByRole("dialog");
    await expect(mobile.getByRole("link", { name: "Meu progresso" })).toBeVisible();
    await expect(mobile.getByRole("link", { name: /biblioteca/i })).toHaveCount(0);
    await page.getByRole("dialog").getByText("Meu perfil").click();
    await page.getByRole("main").getByRole("link", { name: "Alterar senha" }).click();
    await expect(page).toHaveURL(/\/nova-senha$/);
    const back = page.getByRole("link", { name: "Voltar", exact: true });
    await expect(back).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/\/perfil$/);
    await page.getByLabel("Abrir menu").click();
    await expect(page.getByRole("link", { name: "Indicadores" })).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
    await page.getByRole("link", { name: "Meus pedidos" }).click();
    await expect(page).toHaveURL(/\/area\/pedidos$/);
    await expect(back).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/\/perfil$/);
    await page.goto("/catalogo?idioma=ingles&nivel=A1");
    await page.getByRole("link", { name: "Carrinho", exact: true }).click();
    await expect(page).toHaveURL(/\/carrinho$/);
    await expect(back).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/catalogo\?idioma=ingles&nivel=A1$/);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/area/notificacoes");
    const header = page.getByRole("banner");
    await expect(header.getByRole("navigation")).toHaveCount(1);
    await expect(header.getByRole("link", { name: "Meu progresso" })).toBeVisible();
    await expect(header.getByRole("link", { name: /biblioteca/i })).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      const side = await header.getByRole("navigation").boundingBox();
      const main = await page.getByRole("main").boundingBox();
      expect(side!.x + side!.width).toBeLessThanOrEqual(main!.x);
    }
    await expect(page.getByRole("button", { name: "Atalhos" })).toHaveCount(0);
    await page.getByLabel("Recolher menu").click();
    await expect(page.locator("body")).toHaveCSS("padding-left", "80px");
    await page.getByLabel("Expandir menu").click();
    await header.getByText("Configurações").click();
    await expect(page.getByLabel("Movimento")).toHaveCount(0);
    await page.getByLabel("Aparência").selectOption("dark");
    await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
    await page.getByLabel("Aparência").selectOption("light");
    await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
    await page.getByLabel("Aparência").selectOption("dark");
    await page.getByLabel("Idioma do sistema").selectOption("es");
    await page.getByText("Salvar preferências").click();
    await expect(header.getByText("Mi progreso")).toBeVisible();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByText("Guardar preferencias")).toBeVisible();
    await header.getByText("Mi progreso").click();
    await expect(page.getByText("Tu espacio de estudio")).toBeVisible();
    await expect(page).toHaveURL(/\/area\/aluno$/);
  } finally {
    await s.cleanup();
  }
});
test("aprendizagem no celular, retomada, expiração e renovação pelo carrinho", async ({
  page,
}) => {
  const s = commerceSandbox();
  try {
    const student = await s.student();
    const id = crypto.randomUUID();
    await s.db
      .from("products")
      .insert({
        id,
        title: "Curso temporário",
        language: "ingles",
        level: "A1",
        slug: s.prefix,
        kind: "curso",
        price_cents: 12345,
        access_days: 365,
        description: "Descrição",
        summary: "Resumo",
        cover: 0,
        published: true,
      })
      .throwOnError();
    const file = crypto.randomUUID();
    const pdf = await PDFDocument.create();
    pdf.addPage();
    const bytes = await pdf.save();
    const { error } = await s.db.storage
      .from("fluent-files")
      .upload(id + "/lesson/" + file + ".pdf", bytes, { contentType: "application/pdf" });
    if (error) throw error;
    const [, second] = await s.lessons(id, file);
    await s.db
      .from("product_access")
      .insert({
        student_id: student.id,
        product_id: id,
        starts_at: new Date(Date.now() - 3600000),
        expires_at: new Date(Date.now() + 3600000),
      })
      .throwOnError();
    await page.setViewportSize({ width: 375, height: 820 });
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill(student.email);
    await page.getByLabel("Senha", { exact: true }).fill(student.password);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByText("Iniciar curso")).toBeVisible();
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(375);
    await page.getByText("Iniciar curso").click();
    await expect(page.getByRole("dialog").getByText(/próxima versão/)).toBeVisible();
    await page.keyboard.press("Escape");
    await page.goto("/area/acesso/" + id);
    await expect(page.getByText("Texto de Saudações")).toBeVisible();
    const path = "/area/arquivos/" + id + "/" + file;
    await expect(page.getByText("Baixar material 1 (PDF)")).toHaveAttribute("href", path);
    expect(await (await page.request.get(path)).body()).toEqual(Buffer.from(bytes));
    expect(
      (
        await page.request.get("/area/arquivos/" + id + "/" + crypto.randomUUID())
      ).status(),
    ).toBe(404);
    await page.getByText("Marcar como concluída").click();
    await expect(page.getByText("50%")).toBeVisible();
    await page.getByText("Próxima aula →").click();
    await expect(page.getByText("Texto de Despedidas")).toBeVisible();
    await expect
      .poll(async () => (await student.client.rpc("student_library")).data?.[0]?.last)
      .toBe(second);
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(375);
    await page.goto("/area/aluno");
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.getByText("Continuar curso")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Atalhos" })).toHaveCount(0);
    await expect(page.getByText("Ver biblioteca")).toHaveCount(0);
    await expect(page.getByText("50%")).toBeVisible();
    await page.goto("/area/acesso/" + id);
    await expect(page.getByText("Texto de Despedidas")).toBeVisible();
    await s.db
      .from("product_access")
      .update({ expires_at: new Date(Date.now() - 60000) })
      .eq("student_id", student.id)
      .throwOnError();
    await page.reload();
    expect((await page.request.get(path)).status()).toBe(404);
    await expect(page.getByText("Acesso indisponível")).toBeVisible();
    await page.goto("/area/aluno");
    await expect(page.getByText("Expirados (1)")).toBeVisible();
    await expect(page.getByText("50%")).toBeVisible();
    await page.getByText("Detalhes do acesso").click();
    await page.getByRole("dialog").getByText("Renovar acesso").click();
    await expect(page).toHaveURL(/carrinho/);
    await expect(page.getByRole("link", { name: "Curso temporário" })).toBeVisible();
  } finally {
    await s.cleanup();
  }
});
