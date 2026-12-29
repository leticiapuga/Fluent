import { test, expect, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { sandbox } from "../education-fixtures";

test.skip(process.env.FLUENT_LOCAL_TESTS !== "1", "Requer Supabase local");
async function login(page: Page, account: { email: string; password: string }) {
  page.setDefaultTimeout(6000);
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(account.email);
  await page.getByLabel("Senha", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/area\//);
}
async function create(page: Page, slug: string, kind: string) {
  await page.goto("/area/gestao/novo", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Título").fill("Material " + slug);
  await page.getByLabel("Endereço").fill(slug);
  await page.getByLabel("Resumo").fill("Resumo do conteúdo");
  await page.getByLabel("Descrição completa").fill("Detalhes do conteúdo");
  await page.getByLabel("Formato").selectOption(kind);
  await page.getByLabel("Preço").fill("19,99");
  if (kind === "ebook") await page.getByLabel("Acesso em dias").fill("90");
  else await expect(page.getByLabel("Acesso em dias")).toHaveValue("365");
  await page.getByText("Salvar produto").click();
  await expect(page).toHaveURL(/gestao\/[a-f0-9-]{36}\?aviso=salvo/);
  await expect(page.getByText("Fora da loja")).toBeVisible();
  return new URL(page.url()).pathname;
}
async function pdf() {
  const doc = await PDFDocument.create();
  doc.addPage();
  return {
    name: "aula.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await doc.save()),
  };
}
test("cadastra e-book, envia capa e protege PDF privado", async ({ page, request }) => {
  const { user, prefix, cleanup, guest, db } = sandbox();
  try {
    await login(page, await user("administrador"));
    const path = await create(page, prefix, "ebook");
    await page.getByText("Editar produto, preço e acesso").click();
    await page.getByLabel("Preço").fill("24,50");
    await page.getByLabel("Acesso em dias").fill("120");
    await page.getByText("Salvar produto").click();
    await expect
      .poll(
        async () =>
          (await db.from("products").select("price_cents,access_days").eq("slug", prefix))
            .data,
      )
      .toEqual([{ price_cents: 2450, access_days: 120 }]);
    await page.getByText("Publicar na loja").click();
    await expect(page.getByText(/Envie o PDF/)).toBeVisible();
    await page.getByLabel("E-book (PDF").setInputFiles(await pdf());
    await page.getByText("Enviar e-book").click();
    const download = page.getByText("Baixar PDF atual");
    await expect(download).toBeVisible();
    const href = (await download.getAttribute("href"))!;
    expect((await page.request.get(href)).headers()["content-type"]).toBe(
      "application/pdf",
    );
    expect((await request.get(href, { maxRedirects: 0 })).status()).not.toBe(200);
    const product = path.split("/").pop(),
      file = href.split("/").pop();
    expect(
      (
        await guest()
          .storage.from("fluent-files")
          .download(product + "/book/" + file + ".pdf")
      ).error,
    ).toBeTruthy();
    await page.getByText("Gerenciar capa").click();
    await page.getByLabel("Imagem de capa").setInputFiles("public/hero.webp");
    await page.getByText("Enviar capa").click();
    await expect(page.locator('[style*="/capas/"]')).toHaveCount(1);
    await page.getByText("Publicar na loja").click();
    await expect(page.getByText("Publicado na loja")).toBeVisible();
    await page.goto("/catalogo/" + prefix);
    await expect(page.getByText("Acesso por 120 dias")).toBeVisible();
    await expect(page.getByText(/24,50/)).toBeVisible();
    const image = await page
      .locator('[style*="/capas/"]')
      .evaluate((el) => getComputedStyle(el).backgroundImage.slice(5, -2));
    expect((await request.get(image)).headers()["content-type"]).toBe("image/webp");
    await page.goto(path);
    await page.getByText("Despublicar").click();
    await expect(page.getByText("Fora da loja")).toBeVisible();
    expect((await request.get(image)).status()).toBe(404);
  } finally {
    await cleanup();
  }
});
test("vincula, reordena, envia, rejeita e aprova nova versão", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(60000);
  const { user, prefix, cleanup } = sandbox();
  const editor = await browser.newPage({
    baseURL,
    viewport: { width: 375, height: 890 },
  });
  try {
    const teacher = await user("professor");
    await login(page, await user("administrador"));
    const path = await create(page, prefix, "curso");
    await page
      .getByRole("combobox", { name: "Professor", exact: true })
      .selectOption(teacher.id);
    await page.getByText("Vincular professor").click();
    await expect(page.getByText("Desvincular")).toBeVisible();
    await login(editor, teacher);
    await editor.getByRole("main").getByText("Meus cursos").click();
    await editor.getByText("Material " + prefix).click();
    await expect(editor.getByText("Publicar na loja")).toHaveCount(0);
    await editor.getByText("Adicionar módulo").click();
    await editor.getByLabel("Título do módulo").fill("Introdução");
    for (const title of ["Um", "Dois"]) {
      await editor.getByText("Adicionar aula").click();
      await editor.getByLabel("Título da aula").last().fill(title);
      await editor
        .getByLabel("Texto da aula")
        .last()
        .fill("Conteúdo " + title);
    }
    await editor.getByLabel("Subir aula 2").click();
    await editor
      .getByLabel("Adicionar material")
      .first()
      .setInputFiles(await pdf());
    await editor.getByText("Salvar rascunho").click();
    await expect(editor.getByText("Versão 1 · Rascunho")).toBeVisible();
    await editor.getByText("Adicionar módulo").click();
    await editor.getByLabel("Título do módulo").last().fill("Vocabulário");
    await editor.getByLabel("Subir módulo 2").click();
    await expect(editor.getByLabel("Título do módulo").first()).toHaveValue(
      "Vocabulário",
    );
    await editor.getByText("Remover módulo").first().click();
    await expect(editor.getByLabel("Título da aula").first()).toHaveValue("Dois");
    expect(await editor.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(
      375,
    );
    await editor.getByText("Enviar para aprovação").click();
    await expect(editor.getByText("Versão 1 · Aguardando aprovação")).toBeVisible();
    await page.goto("/area/gestao?fila=revisao");
    await page.getByText("Material " + prefix).click();
    const material = page.getByText("Material 1 (PDF)");
    await expect(material).toBeVisible();
    expect(
      (await page.request.get((await material.getAttribute("href"))!)).headers()[
        "content-type"
      ],
    ).toBe("application/pdf");
    await page.getByLabel("Justificativa").fill("Revisar exemplo");
    await page.getByText("Rejeitar conteúdo").click();
    await expect(page.getByText("Versão 1 · Rejeitado")).toBeVisible();
    await editor.goto(path);
    await expect(editor.getByText(/Revisar exemplo/)).toBeVisible();
    await editor.getByLabel("Texto da aula").first().fill("Exemplo revisto");
    await editor.getByText("Enviar para aprovação").click();
    await expect(editor.getByText("Versão 2 · Aguardando aprovação")).toBeVisible();
    await page.goto(path);
    await page.getByText("Aprovar conteúdo").click();
    await expect(page.getByText("Versão 2 · Aprovado")).toBeVisible();
    await expect(page.getByText("Fora da loja")).toBeVisible();
  } finally {
    await editor.close();
    await cleanup();
  }
});
