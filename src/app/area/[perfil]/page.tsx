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
  return (
    <Panel signed title={"Área do " + person.role} code={aviso}>
      <p className="break-words">Olá, {person.full_name}!</p>
      <nav className="flex flex-wrap gap-4">
        <Link href="/area/notificacoes">Notificações</Link>
        {person.role !== "aluno" && <Link href="/area/indicadores">Indicadores</Link>}
        {person.role === "administrador" && (
          <Link href="/area/automacoes">Central de automações</Link>
        )}
      </nav>
      {person.role !== "professor" && (
        <Link href="/area/atendimento" className="outline-btn">
          Central de atendimento
        </Link>
      )}
      {person.role === "aluno" && <Dashboard db={db} />}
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
