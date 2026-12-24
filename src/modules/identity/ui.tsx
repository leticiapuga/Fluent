import Link from "next/link";
import { Card } from "@/components/ui/card";
import { logout } from "./actions";
export type Query = Promise<Record<string, string | string[] | undefined>>;
const messages: Record<string, string> = {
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
    <main
      className={"identity mx-auto px-5 py-12 " + (signed ? "max-w-3xl" : "max-w-lg")}
    >
      <nav className="mb-6 flex flex-wrap items-center gap-4">
        <Link className="mr-auto text-2xl font-bold" href="/">
          Fluent
        </Link>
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
      <Card className="grid gap-5 p-6 sm:p-9">
        <h1 className="text-2xl font-bold">{title}</h1>
        <Notice code={code} />
        {children}
      </Card>
    </main>
  );
}
