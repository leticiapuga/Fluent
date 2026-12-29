import { T } from "@/components/language";
import { notFound } from "next/navigation";
import Link from "next/link";
import { role } from "@/modules/identity/domain";
import { session } from "@/modules/identity/session";
import { Panel, type Query } from "@/modules/identity/ui";
import { Accounts } from "@/modules/identity/accounts";
import { Dashboard } from "@/modules/learning/library";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ perfil: string }>;
  searchParams: Query;
}) {
  const parsed = role.safeParse((await params).perfil);
  if (!parsed.success) notFound();
  const { person, db } = await session(parsed.data);
  const { aviso, pagina } = await searchParams;
  if (person.role === "aluno") {
    return <Dashboard db={db} name={person.full_name} code={aviso} />;
  }
  return (
    <Panel signed title={"Área do " + person.role} code={aviso}>
      <p className="break-words">
        <T>Olá,</T> {person.full_name}!
      </p>
      <nav className="flex flex-wrap gap-4">
        <Link href="/area/notificacoes">
          <T>Notificações</T>
        </Link>
        <Link href="/area/indicadores">
          <T>Indicadores</T>
        </Link>
        {person.role === "administrador" && (
          <Link href="/area/automacoes">
            <T>Central de automações</T>
          </Link>
        )}
      </nav>
      {person.role !== "professor" && (
        <Link href="/area/atendimento" className="outline-btn">
          <T>Central de atendimento</T>
        </Link>
      )}
      {["administrador", "professor"].includes(person.role) && (
        <Link href="/area/gestao" className="btn">
          {person.role === "administrador"
            ? "Gerenciar produtos e revisões"
            : "Meus cursos"}
        </Link>
      )}
      {person.role === "administrador" && <Accounts page={Number(pagina)} />}
    </Panel>
  );
}
