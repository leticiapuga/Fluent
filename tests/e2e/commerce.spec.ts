import { PDFDocument } from "pdf-lib";
import { test, expect } from "@playwright/test";
import { commerceSandbox } from "../commerce-fixtures";
import AxeBuilder from "@axe-core/playwright";
test.skip(process.env.FLUENT_LOCAL_TESTS !== "1", "Requer Supabase local");
test("carrinho persistente, login, pedido, retorno sem confirmação e cancelamento", async ({
  page,
}) => {
  const env = commerceSandbox();
  try {
    const student = await env.student();
    await page.setViewportSize({ width: 375, height: 820 });
    await page.goto("/catalogo/ingles-do-zero");
    await page.getByText("Adicionar ao carrinho").click();
    await expect(page).toHaveURL(/carrinho/);
    await page.reload();
    await page.getByRole("link", { name: "Inglês do zero" }).click();
    await page.getByText("Adicionar ao carrinho").click();
    await expect(page.getByRole("button", { name: /Remover/ })).toHaveCount(1);
    await page.goto("/catalogo/espanhol-para-viagens");
    await page.getByText("Adicionar ao carrinho").click();
    await expect(page.getByText(/189,80/)).toHaveCount(2);
    await page.getByRole("button", { name: /Remover Espanhol/ }).click();
    await expect(page.getByText(/149,90/)).toHaveCount(3);
    await page.getByText("Entrar para continuar").click();
    await page.getByLabel("E-mail").fill(student.email);
    await page.getByLabel("Senha", { exact: true }).fill(student.password);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/carrinho/);
    expect((await student.client.from("cart_items").select()).data).toHaveLength(1);
    await page.getByText("Continuar para confirmação").click();
    await expect(page.getByText(student.email, { exact: false })).toBeVisible();
    await page.getByText("Confirmar compra").click();
    await expect(page).toHaveURL(/area\/pedidos\//);
    const url = page.url();
    await page.goto(url + "?success=true&payment_status=paid");
    await expect(page.getByRole("heading", { name: "Pagamento pendente" })).toBeVisible();
    expect((await student.client.from("product_access").select()).data).toEqual([]);
    await page.getByText("Cancelar pedido").click();
    await expect(
      page.getByRole("heading", { name: "Pagamento cancelado" }),
    ).toBeVisible();
    await page.getByLabel("Abrir menu").click();
    await page.getByRole("dialog").getByText("Meus pedidos").click();
    await page.getByText("Ver pedido").click();
    await expect(
      page.getByRole("heading", { name: "Pagamento cancelado" }),
    ).toBeVisible();
    for (const path of ["/carrinho", "/area/pedidos", new URL(url).pathname]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(
        375,
      );
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(violations.map((v) => v.id)).toEqual([]);
    }
  } finally {
    await env.cleanup();
  }
});

test("PDF privado fora do catálogo só pode ser baixado durante a vigência", async ({
  page,
}) => {
  const env = commerceSandbox();
  try {
    const student = await env.student();
    const id = crypto.randomUUID(),
      file = crypto.randomUUID();
    await env.db
      .from("products")
      .insert({
        id,
        title: "Livro temporário",
        language: "ingles",
        level: "A1",
        slug: env.prefix,
        kind: "ebook",
        price_cents: 1500,
        access_days: 30,
        description: "Descrição",
        summary: "Resumo",
        cover: 0,
        published: false,
      })
      .throwOnError();
    const pdf = await PDFDocument.create();
    pdf.addPage();
    const bytes = await pdf.save();
    const { error } = await env.db.storage
      .from("fluent-files")
      .upload(id + "/book/" + file + ".pdf", bytes, { contentType: "application/pdf" });
    if (error) throw error;
    await env.db
      .from("ebook_files")
      .insert({ product_id: id, file_id: file })
      .throwOnError();
    await env.db
      .from("product_access")
      .insert({
        student_id: student.id,
        product_id: id,
        starts_at: new Date(Date.now() - 3600000),
        expires_at: new Date(Date.now() + 3600000),
      })
      .throwOnError();
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill(student.email);
    await page.getByLabel("Senha", { exact: true }).fill(student.password);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/area\/aluno/);
    await page.getByText("Abrir e-book").click();
    await expect(page.getByRole("dialog").getByText(/próxima versão/)).toBeVisible();
    await page.goto("/area/acesso/" + id);
    const path = "/area/arquivos/" + id + "/" + file;
    await expect(page.getByText("Baixar e-book (PDF)")).toHaveAttribute("href", path);
    const response = await page.request.get(path);
    expect(await response.body()).toEqual(Buffer.from(bytes));
    await env.db
      .from("product_access")
      .update({ expires_at: new Date(Date.now() - 60000) })
      .eq("student_id", student.id)
      .throwOnError();
    expect((await page.request.get(path)).status()).toBe(404);
  } finally {
    await env.cleanup();
  }
});
