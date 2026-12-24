import Link from "next/link";
import { Navigation } from "@/components/navigation";
import { Brand } from "@/components/ui/brand";
import { createClient } from "@/lib/supabase/server";
import { logError } from "@/lib/errors";
async function account() {
  try {
    const db = await createClient();
    const {
      data: { user },
    } = await db.auth.getUser();
    if (!user) return;
    const { data } = await db
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .eq("active", true)
      .maybeSingle();
    return data?.full_name;
  } catch (error) {
    logError("store.account", error);
  }
}
export const dynamic = "force-dynamic";
export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const name = await account();
  return (
    <>
      <a className="sr-only focus:not-sr-only" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Navigation name={name} />
      <main id="conteudo" className="wrap min-h-[65vh] pb-16">
        {children}
      </main>
      <footer className="border-t border-border bg-white py-12">
        <div className="wrap grid gap-9 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <Brand />
            <p className="mt-3">Outro idioma, novas conversas.</p>
            <p className="mt-4 text-sm text-muted">
              Escola fictícia · Projeto demonstrativo
            </p>
          </div>
          <div>
            <strong>Explorar</strong>
            <Link href="/catalogo">Catálogo</Link>
            <Link href="/catalogo?tipo=curso">Cursos</Link>
            <Link href="/catalogo?tipo=ebook">E-books</Link>
          </div>
          <div>
            <strong>Minha conta</strong>
            {name ? (
              <>
                <Link href="/area">Minha área</Link>
                <Link href="/perfil">Perfil</Link>
              </>
            ) : (
              <>
                <Link href="/entrar">Entrar</Link>
                <Link href="/cadastro">Criar conta</Link>
                <Link href="/recuperar">Recuperar senha</Link>
              </>
            )}
          </div>
          <div>
            <strong>Institucional</strong>
            <Link href="/#sobre">Sobre o Fluent</Link>
            <Link href="/#como">Como funciona</Link>
            <Link href="https://github.com/leticiapuga/Fluent">Projeto no GitHub</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
