import { PDFDocument } from "pdf-lib";
import { test, expect } from "@playwright/test";
import { commerceSandbox } from "../commerce-fixtures";
test.skip(process.env.FLUENT_LOCAL_TESTS !== "1", "Requer Supabase local");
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
        access_days: 30,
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
    await page.getByText("Iniciar curso").click();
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
    await page.getByText("Continuar curso").click();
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
    await page.getByText("Renovar acesso").click();
    await expect(page).toHaveURL(/carrinho/);
    await expect(page.getByRole("link", { name: "Curso temporário" })).toBeVisible();
  } finally {
    await s.cleanup();
  }
});
