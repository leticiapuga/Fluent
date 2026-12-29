import { test, expect, type Page } from "@playwright/test";
import { sandbox } from "../education-fixtures";
test.skip(process.env.FLUENT_LOCAL_TESTS !== "1", "Requer Supabase local");
async function enter(page: Page, user: { email: string; password: string }) {
  await page.context().clearCookies();
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(user.email);
  await page.getByLabel("Senha", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/area\/(aluno|administrador|atendente)$/);
  await page.getByLabel("Abrir menu").click();
  await page.getByRole("dialog").getByText("Central de atendimento").click();
  await expect(page).toHaveURL(/area\/atendimento/);
}
test("aluno abre, administração distribui, atendente resolve e aluno avalia", async ({
  page,
}) => {
  const env = sandbox();
  const student = await env.user("aluno");
  try {
    const admin = await env.user("administrador");
    const agent = await env.user("atendente");
    const name = "Agente " + env.prefix;
    await env.db
      .from("profiles")
      .update({ full_name: name })
      .eq("id", agent.id)
      .throwOnError();
    await page.setViewportSize({ width: 375, height: 820 });
    await enter(page, student);
    await page.getByText("Abrir chamado").click();
    await page.getByLabel("Assunto").fill(env.prefix);
    const category = page.getByRole("combobox", { name: "Categoria" });
    await category.click();
    const field = await category.boundingBox();
    const list = await page.getByRole("listbox").boundingBox();
    expect(list!.width).toEqual(field!.width);
    expect(list!.y).toBeGreaterThanOrEqual(field!.y + field!.height);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(category).toContainText("Acesso aos produtos");
    await page.getByLabel("Descrição").fill("Onde encontro o curso?");
    await page.getByText("Enviar chamado").click();
    await expect(page.getByText("Prioridade alta")).toBeVisible();
    const path = new URL(page.url()).pathname;
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(375);
    await env.db
      .from("support_agents")
      .insert({ id: agent.id, available: true, categories: ["acesso"] })
      .throwOnError();
    await env.db
      .from("tickets")
      .update({
        opened_at: new Date(Date.now() - 5 * 3600000),
        due_at: new Date(Date.now() - 3600000),
      })
      .eq("student_id", student.id)
      .throwOnError();
    await enter(page, admin);
    await page.getByRole("link", { name: /Atrasados/ }).click();
    await page.getByRole("link", { name: env.prefix }).click();
    await page.getByLabel("Novo responsável").selectOption(agent.id);
    await page.getByText("Confirmar atribuição").click();
    await expect(page.getByText("Atribuído a " + name)).toBeVisible();
    await enter(page, agent);
    await page.getByLabel("Prioridade").selectOption("alta");
    await page.getByRole("combobox", { name: "Prazo" }).selectOption("atrasado");
    await page.getByText("Filtrar", { exact: true }).click();
    await page.getByText(env.prefix, { exact: true }).click();
    await page.getByLabel("Mensagem").fill("Abra sua biblioteca.");
    await page.getByText("Enviar resposta").click();
    await page.getByLabel("Resolução").fill("Orientação enviada");
    await page.getByText("Resolver chamado").click();
    await expect(page.getByText("Orientação enviada")).toBeVisible();
    await enter(page, admin);
    await page.goto("/area/automacoes");
    const mechanisms = page.getByText("Mecanismos de execução");
    await mechanisms.click();
    const modes = page.locator("select[name=mode]");
    await expect(modes).toHaveCount(3);
    await expect(modes.first()).toHaveValue("nativo");
    await mechanisms.click();
    await page.getByRole("button", { name: "Processar lote disponível" }).click();
    await expect(page.getByText(/Lote processado/)).toBeVisible();
    await page.getByRole("combobox", { name: "Automação" }).selectOption("avaliar");
    await page.getByRole("button", { name: "Filtrar" }).click();
    await expect(
      page.getByRole("heading", { name: "Solicitação de avaliação" }).first(),
    ).toBeVisible();
    await enter(page, student);
    await page.goto("/area/automacoes");
    await expect(page).toHaveURL(/area\/aluno/);
    await page.getByLabel("Abrir menu").click();
    await page.getByRole("dialog").getByRole("link", { name: "Notificações" }).click();
    await page.getByText("Marcar como lida").click();
    await expect(page.getByText(/Lida ·/)).toBeVisible();
    await page.getByText("Chamado resolvido. Como foi o atendimento?").click();
    await expect(page).toHaveURL(new RegExp(path));
    await page.getByLabel("Nota").selectOption("5");
    await page.getByText("Enviar avaliação").click();
    await expect(page.getByText("Avaliação · 5/5")).toBeVisible();
    await expect(page.getByText("Enviar avaliação")).toHaveCount(0);
  } finally {
    await env.db.from("tickets").delete().eq("student_id", student.id).throwOnError();
    await env.cleanup();
  }
});
