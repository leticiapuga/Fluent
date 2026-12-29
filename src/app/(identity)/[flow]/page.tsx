import { T } from "@/components/language";
import Link from "next/link";
import { notFound } from "next/navigation";
import { session } from "@/modules/identity/session";
import { Notice, Panel, Email, Name, Passwords, type Query } from "@/modules/identity/ui";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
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
  switch (flow) {
    case "entrar":
      return (
        <Panel title="Entrar" code={aviso}>
          <form action={signIn}>
            <Email />
            <label>
              <T>Senha</T>
              <input
                type="password"
                name="senha"
                required
                maxLength={256}
                autoComplete="current-password"
              />
            </label>
            <button>
              <T>Entrar</T>
            </button>
          </form>
          <Link href="/recuperar">
            <T>Esqueci minha senha</T>
          </Link>
          <Link href="/cadastro">
            <T>Criar conta</T>
          </Link>
        </Panel>
      );
    case "cadastro":
      return (
        <Panel title="Criar conta" code={aviso}>
          <form action={register}>
            <Name />
            <Email />
            <Passwords />
            <button>
              <T>Criar conta</T>
            </button>
          </form>
        </Panel>
      );
    case "recuperar":
      return (
        <Panel title="Recuperar senha" code={aviso}>
          <form action={recover}>
            <Email />
            <button>
              <T>Enviar instruções</T>
            </button>
          </form>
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
              <T>
                Continue apenas se você solicitou este acesso. A conta do link será aberta
                neste navegador.
              </T>
            </p>
            <button>
              <T>Confirmar e continuar</T>
            </button>
          </form>
        </Panel>
      );
    case "nova-senha":
      await session();
      return (
        <Panel signed title="Definir senha" code={aviso}>
          <form action={newPassword}>
            <Passwords />
            <button>
              <T>Salvar senha</T>
            </button>
          </form>
        </Panel>
      );
    case "perfil": {
      const { person, email } = await session();
      const names = person.full_name.trim().split(/\s+/);
      const initials = (
        names[0][0] + (names.length > 1 ? names.at(-1)![0] : "")
      ).toLocaleUpperCase("pt-BR");
      return (
        <>
          <main
            id="conteudo"
            className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-5 py-7 sm:px-8 sm:py-10"
          >
            <h1 className="text-3xl sm:text-4xl">
              <T>Meu perfil</T>
            </h1>
            <Notice code={aviso} />
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_2fr]">
              <aside
                aria-label="Resumo da conta"
                className="overflow-hidden rounded-3xl border border-border bg-white shadow-sm"
              >
                <div className="relative isolate overflow-hidden bg-deep p-6 text-white sm:p-8">
                  <div
                    aria-hidden
                    className="absolute -right-10 -top-12 -z-10 size-40 rounded-full rounded-bl-none bg-primary rotate-12"
                  />
                  <div
                    aria-hidden
                    className="absolute right-14 top-9 -z-10 size-11 rounded-full rounded-br-none bg-coral -rotate-12"
                  />
                  <div
                    aria-hidden
                    className="mb-5 grid size-20 place-items-center rounded-full bg-lime font-display text-3xl font-extrabold text-deep"
                  >
                    {initials}
                  </div>
                  <h2 className="wrap-anywhere text-2xl">{person.full_name}</h2>
                  <p className="mt-1 capitalize text-teal-100">
                    <T>{person.role}</T>
                  </p>
                </div>
                <div className="px-6 py-3 sm:px-8">
                  <p className="flex items-center gap-3 border-b border-border py-4 text-sm font-semibold text-primary">
                    <CheckCircle2 aria-hidden size={19} />
                    <T>Conta ativa</T>
                  </p>
                  <Link href="/area/notificacoes" className="more w-full py-4 text-sm">
                    <Bell size={19} aria-hidden />
                    <T>Notificações</T>
                    <ArrowRight aria-hidden size={17} className="ml-auto" />
                  </Link>
                </div>
              </aside>
              <div className="grid min-w-0 grid-cols-1 gap-6">
                <section className="rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8">
                  <h2 className="flex items-center gap-3 text-xl sm:text-2xl">
                    <UserRound aria-hidden className="text-primary" />
                    <T>Dados pessoais</T>
                  </h2>
                  <form action={edit} className="mt-6 grid grid-cols-1 gap-5">
                    <div className="text-sm font-semibold">
                      <Name value={person.full_name} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">
                        <T>E-mail de acesso</T>
                      </p>
                      <p className="mt-2 flex items-center gap-3 rounded-xl bg-background px-4 py-3 text-muted">
                        <Mail size={18} aria-hidden className="shrink-0" />
                        <span className="wrap-anywhere">{email}</span>
                      </p>
                    </div>
                    <button className="btn transition-colors duration-200 sm:justify-self-end">
                      <T>Salvar alterações</T>
                    </button>
                  </form>
                </section>
                <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8">
                  <h2 className="flex items-center gap-3 text-xl sm:text-2xl">
                    <LockKeyhole aria-hidden className="text-primary" />
                    <T>Segurança</T>
                  </h2>
                  <Link
                    className="outline-btn transition-colors duration-200 hover:no-underline max-sm:w-full"
                    href="/nova-senha"
                  >
                    <T>Alterar senha</T>
                    <ArrowRight size={17} aria-hidden />
                  </Link>
                </section>
              </div>
            </div>
          </main>
        </>
      );
    }
    default:
      notFound();
  }
}
