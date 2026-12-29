import { T } from "@/components/language";
import { ThemeSelect } from "./theme-select";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { session } from "@/modules/identity/session";
import { settings, preferences } from "@/modules/identity/preferences";
import { Panel, type Query } from "@/modules/identity/ui";

async function save(form: FormData) {
  "use server";
  await session();
  const parsed = settings.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect("/area/configuracoes?aviso=falha");
  const jar = await cookies();
  jar.delete("fluent-motion");
  for (const [key, value] of Object.entries(parsed.data)) {
    jar.set("fluent-" + key, value, {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
      httpOnly: true,
    });
  }
  redirect("/area/configuracoes?aviso=salvo");
}
export default async function Settings({ searchParams }: { searchParams: Query }) {
  await session();
  const prefs = preferences(await cookies());
  return (
    <Panel signed title="Configurações" code={(await searchParams).aviso}>
      <p className="text-muted">
        <T>Estas preferências ficam salvas neste navegador.</T>
      </p>
      <form action={save}>
        <label>
          <T>Idioma do sistema</T>
          <select name="language" defaultValue={prefs.language}>
            <option value="pt-BR">Português (Brasil)</option>
            <option value="en">English</option>
            <option value="es">Español</option>
          </select>
        </label>
        <ThemeSelect theme={prefs.theme} />
        <button>
          <T>Salvar preferências</T>
        </button>
      </form>
    </Panel>
  );
}
