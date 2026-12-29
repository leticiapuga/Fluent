import { T } from "@/components/language";
import Link from "next/link";
import { Brand } from "@/components/ui/brand";
import { navigationRole } from "@/modules/identity/session";
export const dynamic = "force-dynamic";
export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const role = await navigationRole();
  return (
    <>
      <main id="conteudo" className="wrap min-h-[65vh] pb-16">
        {children}
      </main>
      <footer className="border-t border-border bg-white py-12">
        <div className="wrap grid gap-9 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <Brand />
            <p className="mt-3">
              <T>Outro idioma, novas conversas.</T>
            </p>
            <p className="mt-4 text-sm text-muted">
              <T>Escola fictícia · Projeto demonstrativo</T>
            </p>
          </div>
          <div>
            <strong>
              <T>Explorar</T>
            </strong>
            <Link href="/catalogo">
              <T>Catálogo</T>
            </Link>
          </div>
          <div>
            <strong>
              <T>Minha conta</T>
            </strong>
            {role ? (
              <>
                <Link href="/area">
                  <T>{role === "aluno" ? "Meu progresso" : "Minha área"}</T>
                </Link>
                <Link href="/perfil">
                  <T>Perfil</T>
                </Link>
              </>
            ) : (
              <>
                <Link href="/entrar">
                  <T>Entrar</T>
                </Link>
                <Link href="/cadastro">
                  <T>Criar conta</T>
                </Link>
                <Link href="/recuperar">
                  <T>Recuperar senha</T>
                </Link>
              </>
            )}
          </div>
          <div>
            <strong>
              <T>Institucional</T>
            </strong>
            <Link href="/#sobre">
              <T>Sobre o Fluent</T>
            </Link>
            <Link href="/#como">
              <T>Como funciona</T>
            </Link>
            <Link href="https://github.com/leticiapuga/Fluent">
              <T>Projeto no GitHub</T>
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
