import { test, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
test.skip(process.env.FLUENT_LOCAL_TESTS !== "1", "Requer Supabase e Mailpit locais");
function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  expect(url).toBe("http://127.0.0.1:54321");
  return createClient(url, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
async function link(page: Page, email: string, kind: string) {
  const api = "http://127.0.0.1:54324/api/v1";
  await expect
    .poll(
      async () => {
        const { messages } = await (await page.request.get(api + "/messages")).json();
        for (const m of messages) {
          if (m.To[0]?.Address !== email) continue;
          const { HTML } = await (
            await page.request.get(api + "/message/" + m.ID)
          ).json();
          const href = HTML.match(/href="([^"]+)"/)?.[1]?.replaceAll("&amp;", "&");
          if (href && new URL(href).searchParams.get("tipo") === kind) {
            const url = new URL(href);
            await page.goto(url.pathname + url.search);
            return true;
          }
        }
        return false;
      },
      { timeout: 10000 },
    )
    .toBe(true);
  await page.getByRole("button", { name: "Confirmar e continuar" }).click();
}
async function signIn(page: Page, email: string, password: string) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}
async function passwords(page: Page, password: string) {
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByLabel("Confirmar senha").fill(password);
}
async function cleanup(emails: string[]) {
  const db = service();
  const { data } = await db.auth.admin.listUsers({ perPage: 1000 });
  for (const u of data.users)
    if (emails.includes(u.email!)) await db.auth.admin.deleteUser(u.id);
}
test("cadastro, confirmação, isolamento, edição e recuperação", async ({ page }) => {
  test.setTimeout(60000);
  const email = crypto.randomUUID() + "@example.com",
    password = "Aa1!" + crypto.randomUUID();
  const db = service();
  try {
    async function register() {
      await page.goto("/cadastro");
      await page.getByLabel("Nome completo").fill("Alice Local");
      await page.getByLabel("E-mail").fill(email);
      await passwords(page, password);
      await page.getByRole("button", { name: "Criar conta" }).click();
      await expect(page).toHaveURL(/aviso=cadastro/);
    }
    await register();
    await link(page, email, "signup");
    await expect(page).toHaveURL(/area\/aluno/);
    await page.goto("/area/administrador");
    await expect(page).toHaveURL(/area\/aluno/);
    await page.goto("/perfil");
    const summary = page.getByRole("complementary", { name: "Resumo da conta" });
    await expect(summary).toBeVisible();
    await expect(
      page.getByRole("main").getByRole("link", { name: "Alterar senha" }),
    ).toHaveAttribute("href", "/nova-senha");
    await page.setViewportSize({ width: 320, height: 800 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
    await page.setViewportSize({ width: 1440, height: 900 });
    const box = await summary.boundingBox();
    const input = await page.getByLabel("Nome completo").boundingBox();
    expect(input!.x).toBeGreaterThan(box!.x + box!.width);
    await page.getByLabel("Nome completo").fill("Alice Editada");
    await page.getByText("Salvar alterações").click();
    await expect(page.getByText("Alterações salvas.")).toBeVisible();
    await page.getByText("Sair").click();
    await expect(page).toHaveURL(/entrar/);
    await register();
    await signIn(page, email, crypto.randomUUID());
    await expect(page).toHaveURL(/aviso=login/);
    await page.goto("/recuperar");
    await page.getByLabel("E-mail").fill(email);
    await page.getByText("Enviar instruções").click();
    await expect(page).toHaveURL(/aviso=recuperar/);
    await link(page, email, "recovery");
    await expect(page).toHaveURL(/nova-senha/);
    const changed = "Aa1!" + crypto.randomUUID();
    await passwords(page, changed);
    await page.getByText("Salvar senha").click();
    await expect(page).toHaveURL(/perfil\?aviso=salvo/);
    await page.getByText("Sair").click();
    await expect(page).toHaveURL(/entrar/);
    await signIn(page, email, changed);
    await expect(
      page.getByRole("heading", { name: "Olá, Alice Editada!" }),
    ).toBeVisible();
    const user = (await db.auth.admin.listUsers({ perPage: 1000 })).data.users.find(
      (u) => u.email === email,
    )!;
    await db.from("profiles").update({ active: false }).eq("id", user.id);
    await page.goto("/perfil");
    await expect(page).toHaveURL(/aviso=bloqueado/);
    await signIn(page, email, changed);
    await expect(page).toHaveURL(/aviso=bloqueado/);
  } finally {
    await cleanup([email]);
  }
});
for (const role of ["professor", "atendente", "administrador"])
  test("administrador convida " + role + ", desativa e reativa", async ({ page }) => {
    const db = service();
    const email = crypto.randomUUID() + "@example.com",
      teacher = crypto.randomUUID() + "@example.com",
      password = "Aa1!" + crypto.randomUUID();
    try {
      const { data } = await db.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: "Gestora Teste" },
      });
      await db.from("profiles").update({ role: "administrador" }).eq("id", data.user!.id);
      await signIn(page, email, password);
      await expect(page).toHaveURL(/area\/administrador/);
      await page.getByLabel("Nome completo").fill("Professor Local");
      await page.getByLabel("E-mail").fill(teacher);
      await page.getByRole("combobox", { name: "Perfil" }).selectOption(role);
      await page.getByText("Enviar convite").click();
      await expect(page).toHaveURL(/aviso=convidado/);
      const row = page.getByRole("listitem").filter({ hasText: "Professor Local" });
      await row.getByText("Desativar").click();
      await row.getByText("Ativar", { exact: true }).click();
      await expect(row.getByText("Desativar")).toBeVisible();
      await page.getByText("Sair").click();
      await expect(page).toHaveURL(/entrar/);
      await link(page, teacher, "invite");
      await expect(page).toHaveURL(/nova-senha/);
      await passwords(page, "Aa1!" + crypto.randomUUID());
      await page.getByText("Salvar senha").click();
      await expect(page).toHaveURL(/perfil\?aviso=salvo/);
      await page.goto("/area");
      await expect(page).toHaveURL(new RegExp("/area/" + role + "$"));
      const cookies = (await page.context().cookies()).filter((c) =>
        c.name.startsWith("sb-"),
      );
      expect(cookies.length).toBeGreaterThan(0);
      await page
        .context()
        .addCookies(
          cookies.map((c) => ({ ...c, expires: Math.floor(Date.now() / 1000) - 60 })),
        );
      await page.goto("/perfil");
      await expect(page).toHaveURL(/entrar\?aviso=sessao/);
    } finally {
      await cleanup([email, teacher]);
    }
  });
