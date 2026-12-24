import Link from "next/link";
import { notFound } from "next/navigation";
import { session } from "@/modules/identity/session";
import { Panel, Email, Name, Passwords, type Query } from "@/modules/identity/ui";
import {
  register,
  signIn,
  recover,
  newPassword,
  confirm,
  edit,
} from "@/modules/identity/actions";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ flow: string }>;
  searchParams: Query;
}) {
  const { flow } = await params;
  const { aviso, tipo, token } = await searchParams;
  const back = <Link href="/entrar">Voltar para o login</Link>;
  switch (flow) {
    case "entrar":
      return (
        <Panel title="Entrar" code={aviso}>
          <form action={signIn}>
            <Email />
            <label>
              Senha
              <input
                type="password"
                name="senha"
                required
                maxLength={256}
                autoComplete="current-password"
              />
            </label>
            <button>Entrar</button>
          </form>
          <Link href="/recuperar">Esqueci minha senha</Link>
          <Link href="/cadastro">Criar conta de aluno</Link>
        </Panel>
      );
    case "cadastro":
      return (
        <Panel title="Criar conta de aluno" code={aviso}>
          <form action={register}>
            <Name />
            <Email />
            <Passwords />
            <button>Criar conta</button>
          </form>
          {back}
        </Panel>
      );
    case "recuperar":
      return (
        <Panel title="Recuperar senha" code={aviso}>
          <form action={recover}>
            <Email />
            <button>Enviar instruções</button>
          </form>
          {back}
        </Panel>
      );
    case "confirmar":
      return (
        <Panel title="Confirme seu e-mail">
          <form action={confirm}>
            <input
              type="hidden"
              name="token"
              value={typeof token === "string" ? token : ""}
            />
            <input
              type="hidden"
              name="tipo"
              value={typeof tipo === "string" ? tipo : ""}
            />
            <p>
              Continue apenas se você solicitou este acesso. A conta do link será aberta
              neste navegador.
            </p>
            <button>Confirmar e continuar</button>
          </form>
          {back}
        </Panel>
      );
    case "nova-senha":
      await session();
      return (
        <Panel signed title="Definir senha" code={aviso}>
          <form action={newPassword}>
            <Passwords />
            <button>Salvar senha</button>
          </form>
        </Panel>
      );
    case "perfil": {
      const { person, email } = await session();
      return (
        <Panel signed title="Meu perfil" code={aviso}>
          <p className="break-all">
            {email} · {person.role}
          </p>
          <form action={edit}>
            <Name value={person.full_name} />
            <button>Salvar alterações</button>
          </form>
          <Link href="/nova-senha">Alterar senha</Link>
        </Panel>
      );
    }
    default:
      notFound();
  }
}
