import Link from "next/link";
import { Brand } from "@/components/ui/brand";
import { HeroArt } from "@/components/ui/hero-art";
import { Card } from "@/components/ui/card";
import { logout } from "./actions";
export type Query = Promise<Record<string, string | string[] | undefined>>;
const messages: Record<string, string> = {
  arquivo:
    "Envio não concluído. Confira o formato, o tamanho e a disponibilidade do armazenamento.",
  pdf: "Envie o PDF do e-book antes de publicar.",
  motivo: "Informe o motivo da rejeição.",
  enviado: "Conteúdo enviado para aprovação.",
  config: "Configure a URL e a chave pública do Supabase para acessar sua conta.",
  segredo: "Configure a chave secreta do Supabase no servidor para enviar convites.",
  dados:
    "Confira os campos, o nome completo e, se houver, as duas senhas. Elas devem coincidir e seguir os limites indicados.",
  login: "E-mail ou senha inválidos. Verifique também se confirmou o e-mail.",
  bloqueado: "Conta indisponível. Entre em contato com a administração.",
  sessao: "Entre para continuar. Sua sessão pode ter expirado.",
  link: "Link inválido ou expirado. Solicite um novo e-mail.",
  email: "Informe um e-mail válido.",
  nome: "Informe nome e sobrenome, até 120 caracteres.",
  cadastro:
    "Se o cadastro for novo, verifique seu e-mail para confirmar. Se já tiver conta, entre ou recupere sua senha.",
  recuperar:
    "Se houver uma conta para este e-mail, você receberá instruções para redefinir a senha.",
  falha: "Não foi possível concluir. Confira os dados e tente novamente mais tarde.",
  salvo: "Alterações salvas.",
  conviteErro: "Não foi possível enviar o convite. Confira se a conta já existe.",
  parcial:
    "Convite enviado, mas o perfil privilegiado não foi confirmado. Verifique a conta antes de prosseguir.",
  convidado: "Convite enviado.",
};
export function Notice({ code }: { code: unknown }) {
  return typeof code === "string" && Object.hasOwn(messages, code) ? (
    <p role="status" className="rounded-lg bg-slate-100 p-3 text-sm">
      {messages[code]}
    </p>
  ) : null;
}
export function Name({ value }: { value?: string }) {
  return (
    <label>
      Nome completo
      <input
        required
        name="nome"
        autoComplete="name"
        defaultValue={value}
        minLength={3}
        maxLength={120}
      />
    </label>
  );
}
export function Email() {
  return (
    <label>
      E-mail
      <input required name="email" type="email" maxLength={254} autoComplete="email" />
    </label>
  );
}
export function Passwords() {
  return (
    <>
      <label>
        Senha
        <input
          required
          type="password"
          name="senha"
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
        />
      </label>
      <small>
        Use pelo menos 8 caracteres e até 72 bytes. Acentos podem ocupar mais de um byte.
      </small>
      <label>
        Confirmar senha
        <input
          required
          type="password"
          name="confirmacao"
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
        />
      </label>
    </>
  );
}
export function Panel({
  title,
  children,
  code,
  signed = false,
}: {
  title: string;
  children: React.ReactNode;
  code?: unknown;
  signed?: boolean;
}) {
  return (
    <main className={"identity wrap py-8 " + (signed ? "max-w-3xl" : "max-w-6xl")}>
      <nav className="mb-6 flex flex-wrap items-center gap-4">
        <div className="mr-auto">
          <Brand />
        </div>
        <Link href="/catalogo">Catálogo</Link>
        {signed && (
          <>
            <Link href="/area">Minha área</Link>
            <Link href="/perfil">Perfil</Link>
            <form action={logout}>
              <button>Sair</button>
            </form>
          </>
        )}
      </nav>
      <div
        className={
          signed
            ? ""
            : "mx-auto grid max-w-lg items-center gap-12 lg:max-w-none lg:grid-cols-2"
        }
      >
        {!signed && (
          <div className="hidden lg:block">
            <p className="mb-6 font-display text-5xl font-extrabold tracking-tight">
              Outro idioma,
              <br />
              <span className="text-primary">novas conversas.</span>
            </p>
            <HeroArt />
          </div>
        )}
        <Card className="grid min-w-0 grid-cols-1 gap-5 p-5 sm:p-9">
          <h1 className="text-3xl">{title}</h1>
          <Notice code={code} />
          {children}
        </Card>
      </div>
    </main>
  );
}
